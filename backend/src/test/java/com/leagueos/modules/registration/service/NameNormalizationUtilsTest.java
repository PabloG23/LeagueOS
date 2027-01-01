package com.leagueos.modules.registration.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class NameNormalizationUtilsTest {

    @Test
    void normalize_stripsAccentsLowercasesAndCollapsesSpaces() {
        assertEquals("", NameNormalizationUtils.normalize(null));
        assertEquals("", NameNormalizationUtils.normalize("   "));
        assertEquals("angel rosano castillo", NameNormalizationUtils.normalize("  Ángel   Rosano\tCastillo  "));
        assertEquals("jose luis nunez", NameNormalizationUtils.normalize("JOSÉ LUIS NÚÑEZ"));
    }

    @Test
    void buildFullName_handlesNullOrBlankParts() {
        assertEquals("Juan Pérez", NameNormalizationUtils.buildFullName(" Juan ", " Pérez "));
        assertEquals("Juan", NameNormalizationUtils.buildFullName("Juan", ""));
        assertEquals("Pérez", NameNormalizationUtils.buildFullName(null, "Pérez"));
        assertEquals("", NameNormalizationUtils.buildFullName(null, null));
    }
}
