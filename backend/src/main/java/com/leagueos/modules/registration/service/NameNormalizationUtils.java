package com.leagueos.modules.registration.service;

import java.text.Normalizer;
import java.util.Locale;

public final class NameNormalizationUtils {

    private NameNormalizationUtils() {
    }

    public static String normalize(String input) {
        if (input == null) {
            return "";
        }
        String collapsed = input.trim().replaceAll("\\s+", " ");
        String decomposed = Normalizer.normalize(collapsed, Normalizer.Form.NFD);
        String withoutAccents = decomposed.replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return withoutAccents.toLowerCase(Locale.ROOT);
    }

    public static String buildFullName(String firstName, String lastName) {
        String f = firstName != null ? firstName.trim() : "";
        String l = lastName != null ? lastName.trim() : "";
        if (f.isEmpty()) {
            return l;
        }
        if (l.isEmpty()) {
            return f;
        }
        return f + " " + l;
    }
}
