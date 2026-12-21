package io.github.aldepe.portfolio.domain.resume;

import java.util.Locale;

/**
 * How well I know a group of skills, from lowest to highest.
 */
public enum SkillLevel {
    BEGINNER,
    INTERMEDIATE,
    ADVANCED,
    EXPERT;

    /**
     * Reads names like "Expert" or "expert".
     */
    public static SkillLevel fromName(String name) {
        for (SkillLevel level : values()) {
            if (level.name().equals(name.trim().toUpperCase(Locale.ROOT))) {
                return level;
            }
        }
        throw new IllegalArgumentException("Unknown skill level: " + name);
    }
}
