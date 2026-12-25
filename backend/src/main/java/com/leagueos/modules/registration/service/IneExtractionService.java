package com.leagueos.modules.registration.service;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.leagueos.shared.domain.exception.BusinessRuleException;
import lombok.Data;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class IneExtractionService {

    private static final Logger log = LoggerFactory.getLogger(IneExtractionService.class);

    private final RestClient restClient;
    private final String apiKey;
    private final ObjectMapper objectMapper;
    private final List<String> models;

    private static final List<String> FALLBACK_MODELS = List.of(
            "gemini-3.8-flash",             // Prioridad 1: Flash más reciente y reemplazo oficial de 3.7
            "gemini-3.6-flash",             // Respaldo 1: Generación previa estable (aún activa)
            "gemini-flash-latest"           // Respaldo 2: Alias dinámico de último recurso
    );

    private static final int OCR_MAX_IMAGE_DIM = 1500;
    private static final int FACE_DETECT_MAX_IMAGE_DIM = 1024;
    private static final int MAX_AVATAR_DIM = 600;

    /**
     * Pass 1: Focused strictly on high-precision OCR and physical border landmarks (TOP/RIGHT/BOTTOM/LEFT)
     * to avoid CW/CCW semantic ambiguity and rotated bounding-box coordinate drift.
     */
    private static final String OCR_AND_ORIENTATION_PROMPT =
            "Analiza esta imagen de una credencial para votar mexicana (INE/IFE).\n" +
            "Extrae los datos con máxima fidelidad y responde ÚNICAMENTE con este JSON estricto, sin markdown ni texto adicional:\n" +
            "{\n" +
            "  \"nombre\": \"nombre(s) del titular en mayúsculas\",\n" +
            "  \"apellido_paterno\": \"primer apellido en mayúsculas\",\n" +
            "  \"apellido_materno\": \"segundo apellido en mayúsculas\",\n" +
            "  \"curp\": \"CURP de exactamente 18 caracteres alfanuméricos en mayúsculas\",\n" +
            "  \"clave_elector\": \"clave de elector de 18 caracteres alfanuméricos\",\n" +
            "  \"sexo\": \"H o M\",\n" +
            "  \"fecha_nacimiento\": \"fecha en formato YYYY-MM-DD\",\n" +
            "  \"vigencia_anio\": 2030,\n" +
            "  \"header_edge\": \"TOP\",\n" +
            "  \"face_top_edge\": \"TOP\"\n" +
            "}\n\n" +
            "Reglas críticas para VIGENCIA / AÑO:\n" +
            "- Extrae el año en que VENCE la credencial (entero de 4 dígitos):\n" +
            "  * Si dice 'VIGENCIA 2025-2035' o '2025 - 2035' -> extrae 2035.\n" +
            "  * Si dice 'VIGENCIA 2030' o 'DESDE 2020 HASTA 2030' -> extrae 2030.\n" +
            "  * Si no es legible o no aparece, pon null.\n\n" +
            "Reglas críticas para CURP vs CLAVE DE ELECTOR:\n" +
            "- NO confundas CLAVE DE ELECTOR con CURP. El CURP está etiquetado explícitamente como 'CURP'.\n" +
            "- Estructura del CURP: 4 letras + 6 dígitos AAMMDD (= fecha_nacimiento) + sexo (H/M) + 2 letras entidad + 3 consonantes + 2 caracteres finales.\n\n" +
            "Reglas críticas para header_edge y face_top_edge (orientación física en la imagen TAL COMO ESTÁ):\n" +
            "- Usa únicamente uno de estos 4 bordes de la imagen: \"TOP\", \"RIGHT\", \"BOTTOM\", \"LEFT\".\n" +
            "- \"header_edge\": ¿Hacia cuál de los 4 bordes de la imagen está la franja superior del encabezado \"INSTITUTO NACIONAL ELECTORAL\" (opuesta a la zona inferior donde están CURP/CLAVE DE ELECTOR)?\n" +
            "  * \"TOP\": el encabezado está en la parte superior y el texto se lee normal de izquierda a derecha.\n" +
            "  * \"BOTTOM\": la credencial está de cabeza (180°); el encabezado está abajo y el texto está invertido.\n" +
            "  * \"RIGHT\": la credencial está vertical de lado con el encabezado \"INSTITUTO NACIONAL ELECTORAL\" del lado DERECHO de la foto.\n" +
            "  * \"LEFT\": la credencial está vertical de lado con el encabezado \"INSTITUTO NACIONAL ELECTORAL\" del lado IZQUIERDO de la foto.\n" +
            "- \"face_top_edge\": Observa la foto principal del rostro del titular. ¿Hacia cuál borde de la imagen (\"TOP\", \"RIGHT\", \"BOTTOM\", \"LEFT\") apunta la parte superior de su cabeza/cabello (opuesta a la barbilla/cuello)?";

    /**
     * Pass 2: Executed on the ALREADY UPRIGHT image. Uses Gemini's native [ymin, xmin, ymax, xmax] 0..1000
     * object-detection coordinates plus anatomical landmarks (eyes_point, chin_point) to mathematically
     * guarantee the face is right-side up and cleanly framed without text bleed.
     */
    private static final String FACE_GROUNDING_PROMPT =
            "Localiza la FOTOGRAFÍA PRINCIPAL impresa del rostro del titular en esta credencial INE/IFE.\n" +
            "Responde ÚNICAMENTE con este JSON estricto, sin markdown ni explicaciones:\n" +
            "{\n" +
            "  \"face_detected\": true,\n" +
            "  \"head_top_edge\": \"TOP\",\n" +
            "  \"eyes_point\": [380, 185],\n" +
            "  \"chin_point\": [520, 185],\n" +
            "  \"face_box_2d\": [250, 110, 545, 265],\n" +
            "  \"photo_box_2d\": [210, 65, 680, 305]\n" +
            "}\n\n" +
            "Reglas estrictas de coordenadas (escala entera de 0 a 1000 sobre ESTA imagen tal como se muestra, donde y=0 es arriba, y=1000 es abajo, x=0 es izquierda, x=1000 es derecha):\n" +
            "1. Selecciona SOLO la fotografía principal grande del titular. IGNORA la mini-foto fantasma/holograma secundaria más pequeña que aparece del lado derecho en algunas credenciales.\n" +
            "2. \"eyes_point\": [y, x] en el punto medio exacto entre los dos ojos del retrato principal.\n" +
            "3. \"chin_point\": [y, x] en la punta inferior de la barbilla/mentón del retrato principal.\n" +
            "4. \"head_top_edge\": borde de ESTA imagen (\"TOP\", \"RIGHT\", \"BOTTOM\", \"LEFT\") hacia el que apunta la coronilla/frente (en sentido opuesto a la barbilla).\n" +
            "5. \"face_box_2d\": [ymin, xmin, ymax, xmax] delimitando la cabeza completa (desde arriba del cabello hasta debajo de la barbilla, y de oreja a oreja).\n" +
            "6. \"photo_box_2d\": [ymin, xmin, ymax, xmax] delimitando el rectángulo completo de la fotografía impresa del titular (incluyendo el fondo claro de la foto, pero deteniéndose ESTRICTAMENTE ANTES de cualquier letra o etiqueta como 'NOMBRE', 'DOMICILIO', 'CLAVE DE ELECTOR', 'CURP' o firmas).";

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    static class FaceGroundingResponse {
        @JsonProperty("face_detected")
        private Boolean faceDetected;
        @JsonProperty("head_top_edge")
        private String headTopEdge;
        @JsonProperty("eyes_point")
        private int[] eyesPoint;
        @JsonProperty("chin_point")
        private int[] chinPoint;
        @JsonProperty("face_box_2d")
        private int[] faceBox2d;
        @JsonProperty("photo_box_2d")
        private int[] photoBox2d;
    }

    public IneExtractionService(
            @Value("${gemini.api-key}") String apiKey,
            @Value("${gemini.model:gemini-3.8-flash}") String model,
            ObjectMapper objectMapper) {
        java.net.http.HttpClient httpClient = java.net.http.HttpClient.newBuilder()
                .version(java.net.http.HttpClient.Version.HTTP_2)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        org.springframework.http.client.JdkClientHttpRequestFactory requestFactory =
                new org.springframework.http.client.JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(60));
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
        this.apiKey = apiKey;
        this.objectMapper = objectMapper;
        this.models = buildModelPriorityList(model);
    }

    private static List<String> buildModelPriorityList(String primaryModel) {
        Set<String> ordered = new LinkedHashSet<>();
        if (primaryModel != null && !primaryModel.isBlank()) {
            ordered.add(primaryModel.trim());
        }
        ordered.addAll(FALLBACK_MODELS);
        return List.copyOf(ordered);
    }

    public IneExtractionResult extractDataFromIne(byte[] imageBytes, String mimeType) {
        // Step 1: Apply EXIF orientation and decode full-resolution image once
        byte[] exifCorrectedBytes = applyExifOrientation(imageBytes);
        BufferedImage fullResImg = readBufferedImage(exifCorrectedBytes);

        byte[] ocrPayloadBytes = (fullResImg != null)
                ? downscaleForGemini(fullResImg, OCR_MAX_IMAGE_DIM)
                : exifCorrectedBytes;
        String ocrMime = (fullResImg != null) ? "image/jpeg" : ((mimeType != null) ? mimeType : "image/jpeg");

        // Step 2: Pass 1 — Extract OCR text + physical border orientation
        String ocrJsonText = callGeminiWithFallback(OCR_AND_ORIENTATION_PROMPT, ocrPayloadBytes, ocrMime, "LOW", true);

        try {
            IneExtractionResult result = objectMapper.readValue(ocrJsonText, IneExtractionResult.class);
            sanitizeAndValidateCurp(result);

            // Step 3: Pass 2 — Rotate full-res image upright, verify face orientation via anatomical landmarks, and crop
            if (fullResImg != null) {
                int pass1RotateCw = resolvePass1RotationCw(result);
                log.info("Pass 1 orientation — header_edge: {}, face_top_edge: {}, ine_rotation: {}, face_rotation: {} -> rotating {}° CW",
                        result.getHeaderEdge(), result.getFaceTopEdge(), result.getIneRotation(), result.getFaceRotation(), pass1RotateCw);

                BufferedImage candidateUpright = (pass1RotateCw == 0) ? fullResImg : rotateImage(fullResImg, pass1RotateCw);
                byte[] croppedAvatar = detectAndCropFaceTwoPass(candidateUpright, result, pass1RotateCw);
                result.setCroppedFaceBytes(croppedAvatar);
            }

            Arrays.fill(imageBytes, (byte) 0);
            Arrays.fill(exifCorrectedBytes, (byte) 0);
            return result;
        } catch (BusinessRuleException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessRuleException("Error al procesar la respuesta del INE: " + e.getMessage());
        }
    }

    private byte[] detectAndCropFaceTwoPass(BufferedImage candidateUpright, IneExtractionResult pass1Result, int pass1RotateCw) {
        try {
            byte[] previewBytes = downscaleForGemini(candidateUpright, FACE_DETECT_MAX_IMAGE_DIM);
            String groundingJson = callGeminiWithFallback(FACE_GROUNDING_PROMPT, previewBytes, "image/jpeg", "LOW", false);

            if (groundingJson != null) {
                FaceGroundingResponse grounding = objectMapper.readValue(groundingJson, FaceGroundingResponse.class);
                if (isValidBox2d(grounding.getFaceBox2d()) && !Boolean.FALSE.equals(grounding.getFaceDetected())) {
                    int residualCw = resolveResidualRotationFromLandmarks(grounding);

                    if (residualCw != 0) {
                        log.info("Pass 2 landmark check detected residual rotation ({}° CW) — auto-correcting upright image (head_top_edge={}, eyes={}, chin={})",
                                residualCw, grounding.getHeadTopEdge(),
                                Arrays.toString(grounding.getEyesPoint()), Arrays.toString(grounding.getChinPoint()));

                        BufferedImage trulyUpright = rotateImage(candidateUpright, residualCw);

                        // Re-run clean 2D detection on the now-guaranteed upright image so box_2d is in 0° space
                        byte[] retryPreview = downscaleForGemini(trulyUpright, FACE_DETECT_MAX_IMAGE_DIM);
                        String retryJson = callGeminiWithFallback(FACE_GROUNDING_PROMPT, retryPreview, "image/jpeg", "LOW", false);
                        if (retryJson != null) {
                            FaceGroundingResponse retryGrounding = objectMapper.readValue(retryJson, FaceGroundingResponse.class);
                            if (isValidBox2d(retryGrounding.getFaceBox2d()) && !Boolean.FALSE.equals(retryGrounding.getFaceDetected())) {
                                int secondResidual = resolveResidualRotationFromLandmarks(retryGrounding);
                                if (secondResidual == 180) {
                                    // Extra safety if still inverted
                                    trulyUpright = rotateImage(trulyUpright, 180);
                                    int[] flippedFace = transformBox2d(retryGrounding.getFaceBox2d(), 180);
                                    int[] flippedPhoto = transformBox2d(retryGrounding.getPhotoBox2d(), 180);
                                    return cropSmartSquareAvatar(trulyUpright, flippedFace, flippedPhoto);
                                }
                                return cropSmartSquareAvatar(trulyUpright, retryGrounding.getFaceBox2d(), retryGrounding.getPhotoBox2d());
                            }
                        }

                        // Fallback if retry call failed: mathematically transform Pass 2 box_2d into trulyUpright space
                        int[] transformedFace = transformBox2d(grounding.getFaceBox2d(), residualCw);
                        int[] transformedPhoto = transformBox2d(grounding.getPhotoBox2d(), residualCw);
                        return cropSmartSquareAvatar(trulyUpright, transformedFace, transformedPhoto);
                    }

                    log.info("Pass 2 confirmed face upright (0°) — cropping face_box_2d={}, photo_box_2d={}",
                            Arrays.toString(grounding.getFaceBox2d()), Arrays.toString(grounding.getPhotoBox2d()));
                    return cropSmartSquareAvatar(candidateUpright, grounding.getFaceBox2d(), grounding.getPhotoBox2d());
                }
            }
        } catch (Exception e) {
            log.warn("Pass 2 face grounding failed, checking fallback box: {}", e.getMessage());
        }

        // Backward-compatibility fallback (e.g. unit tests providing legacy face_box in Pass 1)
        if (pass1Result.getFaceBox() != null) {
            return cropLegacyFaceBox(candidateUpright, pass1Result, pass1RotateCw);
        }
        return null;
    }

    /**
     * Uses anatomical vector (eyes -> chin) first, falling back to head_top_edge.
     * In an upright face (y increases downward): chin.y > eyes.y (dy > 0) and |dy| >= |dx|.
     */
    int resolveResidualRotationFromLandmarks(FaceGroundingResponse grounding) {
        int[] eyes = grounding.getEyesPoint();
        int[] chin = grounding.getChinPoint();
        if (eyes != null && chin != null && eyes.length >= 2 && chin.length >= 2) {
            int dy = chin[0] - eyes[0];
            int dx = chin[1] - eyes[1];
            int distSq = dx * dx + dy * dy;
            if (distSq >= 144) { // >= 12 units out of 1000 separation
                if (Math.abs(dy) >= Math.abs(dx)) {
                    return (dy >= 0) ? 0 : 180;
                } else {
                    // dx < 0 means eyes are to the RIGHT of chin (top of head points RIGHT -> rotate 270° CW)
                    // dx > 0 means eyes are to the LEFT of chin (top of head points LEFT -> rotate 90° CW)
                    return (dx < 0) ? 270 : 90;
                }
            }
        }
        Integer edgeCw = edgeToClockwiseDegrees(grounding.getHeadTopEdge());
        return (edgeCw != null) ? edgeCw : 0;
    }

    int resolvePass1RotationCw(IneExtractionResult result) {
        Integer headerCw = edgeToClockwiseDegrees(result.getHeaderEdge());
        Integer faceEdgeCw = edgeToClockwiseDegrees(result.getFaceTopEdge());

        // Prefer faceTopEdge when consistent, or headerEdge if faceTopEdge is missing;
        // Pass 2 will verify & self-heal any residual rotation via eyes->chin landmarks anyway.
        if (faceEdgeCw != null && headerCw != null) {
            if (!faceEdgeCw.equals(headerCw)) {
                log.info("Pass 1 header_edge ({}) and face_top_edge ({}) differ — using face_top_edge first, Pass 2 will verify",
                        result.getHeaderEdge(), result.getFaceTopEdge());
            }
            return faceEdgeCw;
        }
        if (faceEdgeCw != null) return faceEdgeCw;
        if (headerCw != null) return headerCw;

        // Legacy fallback (face_rotation / ine_rotation)
        String legacyRot = (result.getFaceRotation() != null)
                ? normalizeRotation(result.getFaceRotation())
                : normalizeRotation(result.getIneRotation());
        return rotationLabelToClockwiseDegrees(legacyRot);
    }

    private Integer edgeToClockwiseDegrees(String edge) {
        if (edge == null) return null;
        return switch (edge.trim().toUpperCase(Locale.ROOT)) {
            case "TOP", "UP", "NORMAL" -> 0;
            case "RIGHT" -> 270;   // Top of card/head is on RIGHT -> rotate 270° CW to bring to TOP
            case "BOTTOM", "DOWN", "UPSIDE_DOWN" -> 180;
            case "LEFT" -> 90;     // Top of card/head is on LEFT -> rotate 90° CW to bring to TOP
            default -> null;
        };
    }

    private int rotationLabelToClockwiseDegrees(String rotation) {
        return switch (rotation) {
            case "ROTATED_90_CW" -> 270;
            case "UPSIDE_DOWN" -> 180;
            case "ROTATED_90_CCW" -> 90;
            default -> 0;
        };
    }

    private boolean isValidBox2d(int[] box) {
        if (box == null || box.length < 4) return false;
        int ymin = box[0], xmin = box[1], ymax = box[2], xmax = box[3];
        int h = ymax - ymin;
        int w = xmax - xmin;
        return h >= 20 && w >= 20 && ymin >= -20 && xmin >= -20 && ymax <= 1020 && xmax <= 1020;
    }

    int[] transformBox2d(int[] box, int cwDegrees) {
        if (!isValidBox2d(box)) return null;
        int ymin = clamp(box[0], 0, 1000);
        int xmin = clamp(box[1], 0, 1000);
        int ymax = clamp(box[2], 0, 1000);
        int xmax = clamp(box[3], 0, 1000);
        return switch (cwDegrees) {
            case 90 -> new int[]{ xmin, 1000 - ymax, xmax, 1000 - ymin };
            case 180 -> new int[]{ 1000 - ymax, 1000 - xmax, 1000 - ymin, 1000 - xmin };
            case 270 -> new int[]{ 1000 - xmax, ymin, 1000 - xmin, ymax };
            default -> new int[]{ ymin, xmin, ymax, xmax };
        };
    }

    /**
     * Crops a clean 1:1 square avatar from an ALREADY UPRIGHT high-res image, expanding strictly within
     * the printed portrait photo boundaries (never crossing right into "NOMBRE"/"DOMICILIO" text)
     * and eliminating stark white letterbox bars.
     */
    byte[] cropSmartSquareAvatar(BufferedImage uprightImg, int[] faceBox2d, int[] photoBox2d) {
        try {
            if (uprightImg == null || !isValidBox2d(faceBox2d)) return null;

            int iW = uprightImg.getWidth();
            int iH = uprightImg.getHeight();

            double fY1 = clamp(faceBox2d[0], 0, 1000) / 1000.0 * iH;
            double fX1 = clamp(faceBox2d[1], 0, 1000) / 1000.0 * iW;
            double fY2 = clamp(faceBox2d[2], 0, 1000) / 1000.0 * iH;
            double fX2 = clamp(faceBox2d[3], 0, 1000) / 1000.0 * iW;

            double fW = fX2 - fX1;
            double fH = fY2 - fY1;
            if (fW < 4 || fH < 4) return null;

            // Reject wide horizontal text-like strips (an upright human head is never > 1.9x wider than tall)
            if (fW / fH > 1.9) {
                log.warn("Rejected anomalous wide box (aspect ratio {}/{} = {}) — likely text strip instead of face",
                        (int) fW, (int) fH, String.format(Locale.ROOT, "%.2f", fW / fH));
                return null;
            }

            // Compute safe expansion limits inside the printed portrait photo (protecting right side from "NOMBRE" text)
            double safeMinX, safeMaxX, safeMinY, safeMaxY;
            if (isValidBox2d(photoBox2d)) {
                double pY1 = clamp(photoBox2d[0], 0, 1000) / 1000.0 * iH;
                double pX1 = clamp(photoBox2d[1], 0, 1000) / 1000.0 * iW;
                double pY2 = clamp(photoBox2d[2], 0, 1000) / 1000.0 * iH;
                double pX2 = clamp(photoBox2d[3], 0, 1000) / 1000.0 * iW;

                safeMinX = Math.max(0, Math.max(Math.min(pX1, fX1), fX1 - 0.45 * fW));
                safeMaxX = Math.min(iW, Math.min(Math.max(pX2, fX2), fX2 + 0.32 * fW));
                safeMinY = Math.max(0, Math.min(pY1, fY1) - 0.06 * fH);
                safeMaxY = Math.min(iH, Math.max(Math.min(pY2, fY2 + 0.30 * fH), fY2));
            } else {
                safeMinX = Math.max(0, fX1 - 0.28 * fW);
                safeMaxX = Math.min(iW, fX2 + 0.20 * fW);
                safeMinY = Math.max(0, fY1 - 0.10 * fH);
                safeMaxY = Math.min(iH, fY2 + 0.22 * fH);
            }

            double availW = Math.max(fW, safeMaxX - safeMinX);
            double availH = Math.max(fH, safeMaxY - safeMinY);
            double desiredSide = Math.max(fW, fH) * 1.06;

            double cropW = Math.min(desiredSide, availW);
            double cropH = Math.min(desiredSide, availH);

            // Make it a pure 1:1 square whenever availW >= 84% of face height (fits full face cleanly without bars)
            if (cropW >= fH * 0.84 && cropH >= cropW) {
                cropH = cropW;
            } else if (cropH >= fW * 0.84 && cropW >= cropH) {
                cropW = cropH;
            }

            double centerX = (fX1 + fX2) / 2.0;
            double centerY = (fY1 + fY2) / 2.0;

            double x1 = centerX - cropW / 2.0;
            if (x1 < safeMinX) x1 = safeMinX;
            if (x1 + cropW > safeMaxX) x1 = Math.max(0, safeMaxX - cropW);

            double y1 = centerY - cropH / 2.0;
            if (y1 < safeMinY) y1 = safeMinY;
            if (y1 + cropH > safeMaxY) y1 = Math.max(0, safeMaxY - cropH);

            int ix = clamp((int) Math.round(x1), 0, iW - 1);
            int iy = clamp((int) Math.round(y1), 0, iH - 1);
            int iw = clamp((int) Math.round(cropW), 1, iW - ix);
            int ih = clamp((int) Math.round(cropH), 1, iH - iy);

            BufferedImage sub = uprightImg.getSubimage(ix, iy, iw, ih);
            int squareSide = Math.max(iw, ih);
            int outDim = Math.min(squareSide, MAX_AVATAR_DIM);

            BufferedImage avatar = new BufferedImage(outDim, outDim, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = avatar.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);

            if (iw == ih) {
                g.drawImage(sub, 0, 0, outDim, outDim, null);
            } else {
                // Sample subtle edge tone from the portrait instead of stark white if slight padding is needed
                g.setColor(sampleBorderColor(sub));
                g.fillRect(0, 0, outDim, outDim);
                double scale = (double) outDim / squareSide;
                int drawW = (int) Math.round(iw * scale);
                int drawH = (int) Math.round(ih * scale);
                g.drawImage(sub, (outDim - drawW) / 2, (outDim - drawH) / 2, drawW, drawH, null);
            }
            g.dispose();

            return encodeJpeg(avatar, 0.92f);
        } catch (Exception e) {
            log.error("Failed to crop smart square avatar: {}", e.getMessage());
            return null;
        }
    }

    private Color sampleBorderColor(BufferedImage img) {
        long r = 0, g = 0, b = 0, count = 0;
        int w = img.getWidth(), h = img.getHeight();
        int step = Math.max(1, h / 16);
        for (int y = 0; y < h; y += step) {
            int rgbL = img.getRGB(0, y);
            int rgbR = img.getRGB(w - 1, y);
            r += ((rgbL >> 16) & 0xff) + ((rgbR >> 16) & 0xff);
            g += ((rgbL >> 8) & 0xff) + ((rgbR >> 8) & 0xff);
            b += (rgbL & 0xff) + (rgbR & 0xff);
            count += 2;
        }
        if (count == 0) return new Color(242, 242, 242);
        return new Color((int) (r / count), (int) (g / count), (int) (b / count));
    }

    private byte[] cropLegacyFaceBox(BufferedImage candidateUpright, IneExtractionResult result, int alreadyRotatedCw) {
        try {
            IneExtractionResult.FaceBox origBox = result.getFaceBox();
            // Transform origBox from pre-rotation space into candidateUpright space
            IneExtractionResult.FaceBox box = transformLegacyFaceBox(origBox, alreadyRotatedCw);

            int iW = candidateUpright.getWidth();
            int iH = candidateUpright.getHeight();
            int x = (int) Math.max(0, box.getX() * iW);
            int y = (int) Math.max(0, box.getY() * iH);
            int w = (int) Math.min(iW - x, box.getW() * iW);
            int h = (int) Math.min(iH - y, box.getH() * iH);
            if (w <= 0 || h <= 0) return null;

            BufferedImage faceCrop = candidateUpright.getSubimage(x, y, w, h);
            int maxDim = Math.max(faceCrop.getWidth(), faceCrop.getHeight());
            BufferedImage avatar = new BufferedImage(maxDim, maxDim, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = avatar.createGraphics();
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, maxDim, maxDim);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(faceCrop, (maxDim - faceCrop.getWidth()) / 2, (maxDim - faceCrop.getHeight()) / 2, null);
            g.dispose();

            return encodeJpeg(avatar, 0.90f);
        } catch (Exception e) {
            log.error("Legacy face crop failed: {}", e.getMessage());
            return null;
        }
    }

    private IneExtractionResult.FaceBox transformLegacyFaceBox(IneExtractionResult.FaceBox orig, int cwDegrees) {
        double ox = orig.getX(), oy = orig.getY(), ow = orig.getW(), oh = orig.getH();
        IneExtractionResult.FaceBox box = new IneExtractionResult.FaceBox();
        switch (cwDegrees) {
            case 90 -> { box.setX(1 - oy - oh); box.setY(ox); box.setW(oh); box.setH(ow); }
            case 180 -> { box.setX(1 - ox - ow); box.setY(1 - oy - oh); box.setW(ow); box.setH(oh); }
            case 270 -> { box.setX(oy); box.setY(1 - ox - ow); box.setW(oh); box.setH(ow); }
            default -> { box.setX(ox); box.setY(oy); box.setW(ow); box.setH(oh); }
        }
        return box;
    }

    @SuppressWarnings("unchecked")
    private String callGeminiWithFallback(String prompt, byte[] imageBytes, String mimeType, String thinkingLevel, boolean throwOnExhaustion) {
        String base64Image = Base64.getEncoder().encodeToString(imageBytes);
        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(
                                Map.of("text", prompt),
                                Map.of("inline_data", Map.of(
                                        "mime_type", mimeType,
                                        "data", base64Image
                                ))
                        ))
                ),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "thinkingConfig", Map.of("thinkingLevel", thinkingLevel)
                )
        );

        String responseString = null;
        for (String currentModel : models) {
            try {
                String url = String.format(
                        "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
                        currentModel, apiKey);
                log.info("Gemini Vision — calling model: {}", currentModel);

                byte[] responseBytes = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(byte[].class);

                if (responseBytes != null && responseBytes.length > 0) {
                    responseString = new String(responseBytes, java.nio.charset.StandardCharsets.UTF_8);
                    break;
                }
            } catch (Exception e) {
                log.warn("Gemini model {} call failed with message: {}", currentModel, e.getMessage());
            }
        }

        if (responseString == null) {
            if (throwOnExhaustion) {
                throw new BusinessRuleException(
                        "El servicio de IA de Google está saturado temporalmente. Intenta de nuevo en unos segundos.");
            }
            return null;
        }

        try {
            Map<String, Object> responseMap = objectMapper.readValue(responseString, Map.class);
            List<Map<String, Object>> candidates = (List<Map<String, Object>>) responseMap.get("candidates");
            if (candidates == null || candidates.isEmpty()) {
                if (throwOnExhaustion) {
                    throw new BusinessRuleException("No se pudo extraer información del INE.");
                }
                return null;
            }

            Map<String, Object> content = (Map<String, Object>) candidates.get(0).get("content");
            List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
            String jsonText = (String) parts.get(0).get("text");
            return jsonText.replaceAll("(?s)```json", "").replaceAll("```", "").trim();
        } catch (BusinessRuleException e) {
            throw e;
        } catch (Exception e) {
            if (throwOnExhaustion) {
                throw new BusinessRuleException("Error al procesar la respuesta del INE: " + e.getMessage());
            }
            return null;
        }
    }

    private void sanitizeAndValidateCurp(IneExtractionResult result) {
        if (result.getCurp() != null && !result.getCurp().isBlank()) {
            String rawCurp = result.getCurp().trim().toUpperCase(Locale.ROOT);

            if (!CurpUtils.isValid(rawCurp)) {
                String repaired = CurpUtils.cleanAndRepair(rawCurp, result.getFechaNacimiento(), result.getSexo());
                if (CurpUtils.isValid(repaired)) {
                    log.info("Auto-corrected CURP OCR from '{}' to '{}'", rawCurp, repaired);
                    result.setCurp(repaired);
                } else if (result.getClaveElector() != null && CurpUtils.isValid(CurpUtils.sanitizeOcr(result.getClaveElector()))) {
                    String swapped = CurpUtils.sanitizeOcr(result.getClaveElector());
                    log.info("Detected swapped CURP from Clave Elector field: '{}'", swapped);
                    result.setCurp(swapped);
                } else {
                    validateCurp(repaired != null ? repaired : rawCurp);
                    result.setCurp(repaired);
                }
            } else {
                result.setCurp(rawCurp);
            }
        }
    }

    private BufferedImage readBufferedImage(byte[] imageBytes) {
        try {
            return ImageIO.read(new ByteArrayInputStream(imageBytes));
        } catch (Exception e) {
            log.warn("Could not decode image bytes into BufferedImage: {}", e.getMessage());
            return null;
        }
    }

    private byte[] downscaleForGemini(BufferedImage src, int maxDim) {
        try {
            int w = src.getWidth();
            int h = src.getHeight();
            int longest = Math.max(w, h);
            BufferedImage target;
            if (longest <= maxDim) {
                target = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
                Graphics2D g = target.createGraphics();
                g.drawImage(src, 0, 0, null);
                g.dispose();
            } else {
                double scale = (double) maxDim / longest;
                int outW = Math.max(1, (int) Math.round(w * scale));
                int outH = Math.max(1, (int) Math.round(h * scale));
                target = new BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB);
                Graphics2D g = target.createGraphics();
                g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
                g.drawImage(src, 0, 0, outW, outH, null);
                g.dispose();
            }
            return encodeJpeg(target, 0.88f);
        } catch (Exception e) {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            try {
                ImageIO.write(src, "jpeg", baos);
            } catch (Exception ignored) {
            }
            return baos.toByteArray();
        }
    }

    private byte[] encodeJpeg(BufferedImage img, float quality) throws Exception {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) {
            ImageIO.write(img, "jpeg", baos);
            return baos.toByteArray();
        }
        ImageWriter writer = writers.next();
        try (MemoryCacheImageOutputStream ios = new MemoryCacheImageOutputStream(baos)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();
            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(quality);
            }
            writer.write(null, new IIOImage(img, null, null), param);
        } finally {
            writer.dispose();
        }
        return baos.toByteArray();
    }

    // -------------------------------------------------------------------------
    // EXIF correction — fixes camera-native rotation stored in JPEG metadata
    // -------------------------------------------------------------------------

    private byte[] applyExifOrientation(byte[] imageBytes) {
        try {
            Metadata metadata = ImageMetadataReader.readMetadata(new ByteArrayInputStream(imageBytes));
            ExifIFD0Directory exifDir = metadata.getFirstDirectoryOfType(ExifIFD0Directory.class);
            int orientation = 1;
            if (exifDir != null && exifDir.containsTag(ExifIFD0Directory.TAG_ORIENTATION)) {
                orientation = exifDir.getInt(ExifIFD0Directory.TAG_ORIENTATION);
            }
            if (orientation == 1) return imageBytes;

            BufferedImage img = ImageIO.read(new ByteArrayInputStream(imageBytes));
            if (img == null) return imageBytes;

            BufferedImage fixed = transformByExifOrientation(img, orientation);
            log.info("Applied EXIF orientation {} to image", orientation);
            return encodeJpeg(fixed, 0.92f);
        } catch (Exception e) {
            log.warn("Could not read EXIF orientation, using image as-is: {}", e.getMessage());
            return imageBytes;
        }
    }

    private BufferedImage transformByExifOrientation(BufferedImage src, int orientation) {
        int w = src.getWidth();
        int h = src.getHeight();
        boolean swapDims = orientation >= 5;
        int outW = swapDims ? h : w;
        int outH = swapDims ? w : h;

        BufferedImage out = new BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        switch (orientation) {
            case 2 -> { g.translate(outW, 0);  g.scale(-1, 1); }
            case 3 -> { g.translate(outW, outH); g.rotate(Math.PI); }
            case 4 -> { g.translate(0, outH);  g.scale(1, -1); }
            case 5 -> { g.rotate(-Math.PI / 2); g.scale(-1, 1); }
            case 6 -> { g.translate(outW, 0);  g.rotate(Math.PI / 2); }
            case 7 -> { g.translate(outW, outH); g.rotate(Math.PI / 2); g.scale(-1, 1); }
            case 8 -> { g.translate(0, outH);  g.rotate(-Math.PI / 2); }
        }
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return out;
    }

    private String normalizeRotation(String rotation) {
        if (rotation == null) return "NORMAL";
        return switch (rotation.trim().toUpperCase(Locale.ROOT)) {
            case "ROTATED_90_CW", "UPSIDE_DOWN", "ROTATED_90_CCW" -> rotation.trim().toUpperCase(Locale.ROOT);
            default -> "NORMAL";
        };
    }

    /**
     * Rotates a BufferedImage by the given clockwise degrees (0, 90, 180, 270).
     */
    BufferedImage rotateImage(BufferedImage src, int cwDegrees) {
        int w = src.getWidth();
        int h = src.getHeight();
        boolean swapDims = (cwDegrees == 90 || cwDegrees == 270);
        int outW = swapDims ? h : w;
        int outH = swapDims ? w : h;

        BufferedImage out = new BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.translate(outW / 2.0, outH / 2.0);
        g.rotate(Math.toRadians(cwDegrees));
        g.drawImage(src, -w / 2, -h / 2, null);
        g.dispose();
        return out;
    }

    private int clamp(int val, int min, int max) {
        return Math.max(min, Math.min(max, val));
    }

    private void validateCurp(String curp) {
        if (curp == null || curp.length() != 18) {
            throw new BusinessRuleException("El CURP extraído debe tener exactamente 18 caracteres.");
        }
        if (!CurpUtils.isValid(curp)) {
            throw new BusinessRuleException("El CURP extraído ('" + curp + "') no tiene un formato válido o su dígito verificador es incorrecto.");
        }
    }
}
