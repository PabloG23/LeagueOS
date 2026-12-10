package com.leagueos.modules.registration.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.time.LocalDate;

@Data
public class IneExtractionResult {
    private String nombre;
    @JsonProperty("apellido_paterno")
    private String apellidoPaterno;
    @JsonProperty("apellido_materno")
    private String apellidoMaterno;
    private String curp;
    @JsonProperty("clave_elector")
    private String claveElector;
    private String sexo;
    @JsonProperty("fecha_nacimiento")
    private LocalDate fechaNacimiento;
    @JsonProperty("face_box")
    private FaceBox faceBox;
    @JsonProperty("vigencia_anio")
    private Integer vigenciaAnio;
    /** How the INE text is oriented in the image: NORMAL | ROTATED_90_CW | UPSIDE_DOWN | ROTATED_90_CCW */
    @JsonProperty("ine_rotation")
    private String ineRotation = "NORMAL";
    /** How the person's face is oriented in the original image, independently of the INE text. */
    @JsonProperty("face_rotation")
    private String faceRotation;
    /** Which image border (TOP | RIGHT | BOTTOM | LEFT) contains the "INSTITUTO NACIONAL ELECTORAL" header. */
    @JsonProperty("header_edge")
    private String headerEdge;
    /** Which image border (TOP | RIGHT | BOTTOM | LEFT) the top of the cardholder's head/hair points toward. */
    @JsonProperty("face_top_edge")
    private String faceTopEdge;

    /** Legacy – kept for backward compat, no longer used for rotation logic */
    @JsonProperty("rotation_degrees")
    private Integer rotationDegrees = 0;

    /** Transient field – holds the cropped face bytes once computed on the backend */
    private transient byte[] croppedFaceBytes;

    @Data
    public static class FaceBox {
        private double x;
        private double y;
        private double w;
        private double h;

        // Explicit setters needed for coordinate transformation in IneExtractionService
        public void setX(double x) { this.x = x; }
        public void setY(double y) { this.y = y; }
        public void setW(double w) { this.w = w; }
        public void setH(double h) { this.h = h; }
    }
}
