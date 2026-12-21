package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.domain.code.LanguageShare;

public record LanguageShareResponse(String language, long bytes, double percent) {

    static LanguageShareResponse from(LanguageShare share) {
        return new LanguageShareResponse(share.language(), share.bytes(), share.percent());
    }
}
