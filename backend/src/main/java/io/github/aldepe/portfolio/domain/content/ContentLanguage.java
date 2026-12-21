package io.github.aldepe.portfolio.domain.content;

import java.util.Locale;

/**
 * Languages the site content is written in. English is the default.
 */
public enum ContentLanguage {
    EN,
    CA,
    ES;

    public static final ContentLanguage DEFAULT = EN;

    /**
     * The short code used in URLs and file names, like "ca".
     */
    public String code() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static ContentLanguage fromCode(String code) {
        for (ContentLanguage language : values()) {
            if (language.code().equalsIgnoreCase(code.trim())) {
                return language;
            }
        }
        throw new IllegalArgumentException("Unknown language: " + code);
    }
}
