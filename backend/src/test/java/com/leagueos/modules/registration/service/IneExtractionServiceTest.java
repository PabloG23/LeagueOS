package com.leagueos.modules.registration.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.leagueos.shared.domain.exception.BusinessRuleException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClient;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("IneExtractionService — Two-Pass Gemini OCR & Upright Face Grounding Suite")
class IneExtractionServiceTest {

    @Mock private RestClient restClient;
    @Mock private RestClient.RequestBodyUriSpec requestBodyUriSpec;
    @Mock private RestClient.RequestBodySpec requestBodySpec;
    @Mock private RestClient.ResponseSpec responseSpec;

    private IneExtractionService ineExtractionService;
    private ObjectMapper objectMapper;
    private byte[] sampleImageBytes;

    @BeforeEach
    void setUp() throws IOException {
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());

        ineExtractionService = new IneExtractionService("TEST_API_KEY", "gemini-3.8-flash", objectMapper);
        ReflectionTestUtils.setField(ineExtractionService, "restClient", restClient);

        BufferedImage img = new BufferedImage(120, 120, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.BLUE);
        g.fillRect(0, 0, 120, 120);
        g.setColor(Color.RED);
        g.fillOval(20, 20, 40, 50);
        g.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "jpeg", baos);
        sampleImageBytes = baos.toByteArray();
    }

    private void mockGeminiResponses(String firstPayload, String... nextPayloads) {
        when(restClient.post()).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
        when(requestBodySpec.contentType(any(MediaType.class))).thenReturn(requestBodySpec);
        when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
        when(requestBodySpec.retrieve()).thenReturn(responseSpec);

        byte[][] restBytes = new byte[nextPayloads.length][];
        for (int i = 0; i < nextPayloads.length; i++) {
            restBytes[i] = nextPayloads[i].getBytes(StandardCharsets.UTF_8);
        }
        if (restBytes.length == 0) {
            when(responseSpec.body(byte[].class)).thenReturn(firstPayload.getBytes(StandardCharsets.UTF_8));
        } else {
            when(responseSpec.body(byte[].class)).thenReturn(firstPayload.getBytes(StandardCharsets.UTF_8), restBytes);
        }
    }

    private String buildGeminiCandidateJson(String jsonText) {
        return """
        {
          "candidates": [
            {
              "content": {
                "parts": [
                  {
                    "text": "%s"
                  }
                ]
              }
            }
          ]
        }
        """.formatted(jsonText.replace("\"", "\\\"").replace("\n", "\\n"));
    }

    @Nested
    @DisplayName("extractDataFromIne — Two-Pass Orientation & Upright Face Cropping")
    class TwoPassExtractions {

        @Test
        @DisplayName("should extract INE data and crop upright square face when orientation is TOP")
        void extractsDataAndCropsFaceTwoPassUpright() throws IOException {
            String pass1Json = """
            {
              "nombre": "CARLOS",
              "apellido_paterno": "GONZÁLEZ",
              "apellido_materno": "PÉREZ",
              "curp": "PERO840112HDFRRB06",
              "clave_elector": "GZPRCL88031509H100",
              "sexo": "H",
              "fecha_nacimiento": "1984-01-12",
              "header_edge": "TOP",
              "face_top_edge": "TOP"
            }
            """;
            String pass2Json = """
            {
              "face_detected": true,
              "head_top_edge": "TOP",
              "eyes_point": [350, 250],
              "chin_point": [550, 250],
              "face_box_2d": [200, 150, 600, 350],
              "photo_box_2d": [150, 100, 700, 420]
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(pass1Json), buildGeminiCandidateJson(pass2Json));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");

            assertThat(result).isNotNull();
            assertThat(result.getNombre()).isEqualTo("CARLOS");
            assertThat(result.getApellidoPaterno()).isEqualTo("GONZÁLEZ");
            assertThat(result.getApellidoMaterno()).isEqualTo("PÉREZ");
            assertThat(result.getCurp()).isEqualTo("PERO840112HDFRRB06");
            assertThat(result.getFechaNacimiento()).isEqualTo(LocalDate.of(1984, 1, 12));
            assertThat(result.getCroppedFaceBytes()).isNotNull();

            BufferedImage avatar = ImageIO.read(new ByteArrayInputStream(result.getCroppedFaceBytes()));
            assertThat(avatar.getWidth()).isEqualTo(avatar.getHeight());
        }

        @Test
        @DisplayName("should rotate 90° CW portrait INE upright (header_edge=RIGHT -> 270° CW) before Pass 2 face crop")
        void rotatesSideways90CwIneUprightBeforeCropping() throws IOException {
            // Build a 100x200 portrait image representing a 90° CW rotated INE:
            // In a 90° CW image, the top of the head (BLUE hair) is on the RIGHT (x=50..100, y=20..80),
            // and the chin (RED chin) is on the LEFT (x=0..50, y=20..80).
            BufferedImage sidewaysImg = new BufferedImage(100, 200, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = sidewaysImg.createGraphics();
            g.setColor(Color.DARK_GRAY);
            g.fillRect(0, 0, 100, 200);
            g.setColor(Color.RED);   // Chin (on left in rotated photo -> should end up at BOTTOM after 270° CW)
            g.fillRect(10, 20, 40, 60);
            g.setColor(Color.BLUE);  // Hair/forehead (on right in rotated photo -> should end up at TOP after 270° CW)
            g.fillRect(50, 20, 40, 60);
            g.dispose();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(sidewaysImg, "png", baos);

            String pass1Json = """
            {
              "nombre": "PABLO ERIK",
              "apellido_paterno": "GONZALEZ",
              "apellido_materno": "CARRASCO",
              "curp": "PERO840112HDFRRB06",
              "header_edge": "RIGHT",
              "face_top_edge": "RIGHT"
            }
            """;
            // After 270° CW rotation, image becomes 200x100 upright:
            // x in [20..80] -> x_norm [100..400]; y in [10..90] -> y_norm [100..900] (BLUE on top y=100..500, RED on bottom y=500..900)
            String pass2Json = """
            {
              "face_detected": true,
              "head_top_edge": "TOP",
              "eyes_point": [350, 250],
              "chin_point": [750, 250],
              "face_box_2d": [100, 100, 900, 400],
              "photo_box_2d": [50, 50, 950, 480]
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(pass1Json), buildGeminiCandidateJson(pass2Json));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(baos.toByteArray(), "image/png");
            BufferedImage avatar = ImageIO.read(new ByteArrayInputStream(result.getCroppedFaceBytes()));

            assertThat(avatar.getWidth()).isEqualTo(avatar.getHeight());
            int topCenterRgb = avatar.getRGB(avatar.getWidth() / 2, avatar.getHeight() / 4);
            int bottomCenterRgb = avatar.getRGB(avatar.getWidth() / 2, (avatar.getHeight() * 3) / 4);

            // Top of avatar MUST be BLUE (hair/forehead) and bottom MUST be RED (chin)
            assertThat(topCenterRgb & 0xff).isGreaterThan((topCenterRgb >> 16) & 0xff);
            assertThat((bottomCenterRgb >> 16) & 0xff).isGreaterThan(bottomCenterRgb & 0xff);
        }

        @Test
        @DisplayName("should self-heal when Pass 1 misclassifies CW vs CCW leaving face upside-down in Pass 2")
        void selfHealsUpsideDownFaceDetectedViaLandmarksInPass2() throws IOException {
            // Start with an upside-down face: RED (chin) at TOP (y=0..50), BLUE (hair) at BOTTOM (y=50..100)
            BufferedImage upsideDownImg = new BufferedImage(100, 100, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = upsideDownImg.createGraphics();
            g.setColor(Color.RED);  // Chin currently at top!
            g.fillRect(0, 0, 100, 50);
            g.setColor(Color.BLUE); // Hair currently at bottom!
            g.fillRect(0, 50, 100, 50);
            g.dispose();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(upsideDownImg, "png", baos);

            // Suppose Pass 1 mistakenly claimed header_edge=TOP (missed the 180° inversion!)
            String pass1Json = """
            {
              "nombre": "PABLO",
              "curp": "PERO840112HDFRRB06",
              "header_edge": "TOP",
              "face_top_edge": "TOP"
            }
            """;
            // Pass 2 sees eyes at y=700 (below chin!) and chin at y=250 (above eyes!) -> dy = -450 -> 180° inversion!
            String pass2InvertedJson = """
            {
              "face_detected": true,
              "head_top_edge": "BOTTOM",
              "eyes_point": [700, 500],
              "chin_point": [250, 500],
              "face_box_2d": [100, 100, 900, 900],
              "photo_box_2d": [0, 0, 1000, 1000]
            }
            """;
            // After self-healing 180° flip, retry Pass 2 confirms upright (eyes y=300, chin y=750)
            String pass2RetryUprightJson = """
            {
              "face_detected": true,
              "head_top_edge": "TOP",
              "eyes_point": [300, 500],
              "chin_point": [750, 500],
              "face_box_2d": [100, 100, 900, 900],
              "photo_box_2d": [0, 0, 1000, 1000]
            }
            """;

            mockGeminiResponses(
                    buildGeminiCandidateJson(pass1Json),
                    buildGeminiCandidateJson(pass2InvertedJson),
                    buildGeminiCandidateJson(pass2RetryUprightJson)
            );

            IneExtractionResult result = ineExtractionService.extractDataFromIne(baos.toByteArray(), "image/png");
            BufferedImage avatar = ImageIO.read(new ByteArrayInputStream(result.getCroppedFaceBytes()));

            // After 180° auto-heal, BLUE (hair) MUST now be at TOP and RED (chin) at BOTTOM!
            int topRgb = avatar.getRGB(avatar.getWidth() / 2, avatar.getHeight() / 4);
            int bottomRgb = avatar.getRGB(avatar.getWidth() / 2, (avatar.getHeight() * 3) / 4);
            assertThat(topRgb & 0xff).isGreaterThan((topRgb >> 16) & 0xff);
            assertThat((bottomRgb >> 16) & 0xff).isGreaterThan(bottomRgb & 0xff);
        }

        @Test
        @DisplayName("should reject anomalous wide horizontal strip (text region instead of face)")
        void rejectsWideHorizontalTextStripBox() {
            String pass1Json = """
            {
              "nombre": "PABLO",
              "curp": "PERO840112HDFRRB06",
              "header_edge": "TOP",
              "face_top_edge": "TOP"
            }
            """;
            // Wide 3:1 horizontal strip (w=750, h=220 -> aspect 3.4 > 1.9) like CLAVE DE ELECTOR / CURP block
            String pass2BadTextBox = """
            {
              "face_detected": true,
              "head_top_edge": "TOP",
              "eyes_point": [650, 500],
              "chin_point": [750, 500],
              "face_box_2d": [600, 150, 820, 900]
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(pass1Json), buildGeminiCandidateJson(pass2BadTextBox));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");
            assertThat(result.getCroppedFaceBytes()).isNull();
        }

        @Test
        @DisplayName("should preserve backward compatibility when legacy single-pass face_box is returned")
        void supportsLegacySinglePassFallback() {
            String legacyJson = """
            {
              "nombre": "JUAN",
              "curp": "PERO840112HDFRRB06",
              "ine_rotation": "ROTATED_90_CCW",
              "face_box": { "x": 0.1, "y": 0.1, "w": 0.3, "h": 0.3 }
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(legacyJson));
            IneExtractionResult r1 = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), null);
            assertThat(r1.getCroppedFaceBytes()).isNotNull();
        }
    }

    @Nested
    @DisplayName("extractDataFromIne — CURP Sanitization")
    class CurpSanitizationTests {

        @Test
        @DisplayName("should auto-correct noisy CURP OCR using cleanAndRepair")
        void autoCorrectsCurpWithMetadata() {
            String ocrJson = """
            {
              "nombre": "ORIBE",
              "apellido_paterno": "PERALTA",
              "curp": "PERO84O112HDFRRB01",
              "sexo": "H",
              "fecha_nacimiento": "1984-01-12",
              "header_edge": "TOP"
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(ocrJson));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");
            assertThat(result.getCurp()).isEqualTo("PERO840112HDFRRB06");
        }

        @Test
        @DisplayName("should detect and swap CURP when placed in clave_elector field")
        void detectsSwappedCurpInClaveElector() {
            String ocrJson = """
            {
              "nombre": "JAVIER",
              "apellido_paterno": "HERNÁNDEZ",
              "curp": "GZPRCL88031509H100",
              "clave_elector": "PERO840112HDFRRB06",
              "fecha_nacimiento": "1988-06-01"
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(ocrJson));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");
            assertThat(result.getCurp()).isEqualTo("PERO840112HDFRRB06");
        }
    }

    @Nested
    @DisplayName("Error Handling and Model Fallbacks")
    class ErrorHandling {

        @Test
        @DisplayName("should fallback to secondary model when primary model throws exception")
        void fallbacksToSecondaryModel() {
            String ocrJson = """
            {
              "nombre": "CARLOS",
              "curp": "PERO840112HDFRRB01"
            }
            """;

            when(restClient.post()).thenReturn(requestBodyUriSpec);
            when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
            when(requestBodySpec.contentType(any(MediaType.class))).thenReturn(requestBodySpec);
            when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
            when(requestBodySpec.retrieve()).thenReturn(responseSpec);

            when(responseSpec.body(byte[].class))
                    .thenThrow(new RuntimeException("503 Service Unavailable"))
                    .thenReturn(buildGeminiCandidateJson(ocrJson).getBytes(StandardCharsets.UTF_8));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");

            assertThat(result).isNotNull();
            assertThat(result.getNombre()).isEqualTo("CARLOS");
        }

        @Test
        @DisplayName("should prioritize configured gemini.model and fall back through active models without duplicates")
        @SuppressWarnings("unchecked")
        void prioritizesConfiguredModelAndUsesThinkingLevel() {
            String ocrJson = """
            {
              "nombre": "LUIS",
              "apellido_paterno": "GARCIA",
              "apellido_materno": "DIAZ",
              "curp": "GADL900101HDFRRN09",
              "sexo": "H",
              "fecha_nacimiento": "1990-01-01"
            }
            """;

            java.util.List<String> calledUrls = new java.util.ArrayList<>();
            java.util.concurrent.atomic.AtomicReference<java.util.Map<String, Object>> capturedBody =
                    new java.util.concurrent.atomic.AtomicReference<>();

            when(restClient.post()).thenReturn(requestBodyUriSpec);
            when(requestBodyUriSpec.uri(anyString())).thenAnswer(inv -> {
                calledUrls.add(inv.getArgument(0));
                return requestBodySpec;
            });
            when(requestBodySpec.contentType(any(MediaType.class))).thenReturn(requestBodySpec);
            when(requestBodySpec.body(any(Object.class))).thenAnswer(inv -> {
                capturedBody.set(inv.getArgument(0));
                return requestBodySpec;
            });
            when(requestBodySpec.retrieve()).thenReturn(responseSpec);
            when(responseSpec.body(byte[].class))
                    .thenThrow(new RuntimeException("503"))
                    .thenReturn(buildGeminiCandidateJson(ocrJson).getBytes(StandardCharsets.UTF_8));

            IneExtractionResult result = ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg");

            assertThat(result.getNombre()).isEqualTo("LUIS");
            assertThat(calledUrls.get(0)).contains("/models/gemini-3.8-flash:generateContent");
            assertThat(calledUrls.get(1)).contains("/models/gemini-3.6-flash:generateContent");

            java.util.Map<String, Object> genConfig = (java.util.Map<String, Object>) capturedBody.get().get("generationConfig");
            assertThat(genConfig).doesNotContainKey("temperature");
            java.util.Map<String, Object> thinkingConfig = (java.util.Map<String, Object>) genConfig.get("thinkingConfig");
            assertThat(thinkingConfig).containsEntry("thinkingLevel", "LOW").doesNotContainKey("thinkingBudget");
        }

        @Test
        @DisplayName("should throw BusinessRuleException when all Gemini models fail")
        void throwsWhenAllModelsFail() {
            when(restClient.post()).thenReturn(requestBodyUriSpec);
            when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
            when(requestBodySpec.contentType(any(MediaType.class))).thenReturn(requestBodySpec);
            when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
            when(requestBodySpec.retrieve()).thenReturn(responseSpec);
            when(responseSpec.body(byte[].class)).thenThrow(new RuntimeException("All models exhausted"));

            assertThatThrownBy(() -> ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg"))
                    .isInstanceOf(BusinessRuleException.class)
                    .hasMessageContaining("El servicio de IA de Google está saturado");
        }

        @Test
        @DisplayName("should throw BusinessRuleException when candidates array is empty")
        void throwsWhenNoCandidates() {
            mockGeminiResponses("{\"candidates\": []}");

            assertThatThrownBy(() -> ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg"))
                    .isInstanceOf(BusinessRuleException.class)
                    .hasMessageContaining("No se pudo extraer información del INE.");
        }

        @Test
        @DisplayName("should throw BusinessRuleException when CURP cannot be validated or repaired")
        void throwsWhenCurpCannotBeRepaired() {
            String ocrJson = """
            {
              "nombre": "TEST",
              "curp": "TOTALLY_INVALID_CURP"
            }
            """;

            mockGeminiResponses(buildGeminiCandidateJson(ocrJson));

            assertThatThrownBy(() -> ineExtractionService.extractDataFromIne(sampleImageBytes.clone(), "image/jpeg"))
                    .isInstanceOf(BusinessRuleException.class)
                    .hasMessageContaining("El CURP extraído");
        }
    }
}
