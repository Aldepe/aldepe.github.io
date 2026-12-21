package io.github.aldepe.portfolio.infrastructure.web.config;

import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

/**
 * Lets controllers take {@code ?lang=ca} as a {@link ContentLanguage}.
 * An unknown code ends as a 400 answer.
 */
@Component
class ContentLanguageConverter implements Converter<String, ContentLanguage> {

    @Override
    public ContentLanguage convert(String code) {
        return ContentLanguage.fromCode(code);
    }
}
