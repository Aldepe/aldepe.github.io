package io.github.aldepe.portfolio.infrastructure.web.config;

import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Documents the {@code lang} parameter the same way on every endpoint that has texts.
 * The exporter reads these values to save one file per language.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Parameter(name = "lang", in = ParameterIn.QUERY, description = "Language of the texts",
        schema = @Schema(type = "string", allowableValues = {"en", "ca", "es"}, defaultValue = "en"))
public @interface LanguageParameter {
}
