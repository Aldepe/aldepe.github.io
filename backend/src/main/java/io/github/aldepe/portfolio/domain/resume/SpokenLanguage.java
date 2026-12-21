package io.github.aldepe.portfolio.domain.resume;

import java.util.Objects;

public record SpokenLanguage(String language, String fluency) {

    public SpokenLanguage {
        Objects.requireNonNull(language, "language is required");
    }
}
