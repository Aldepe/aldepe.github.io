package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import jakarta.validation.constraints.NotEmpty;
import java.nio.file.Path;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * @param files one JSON Resume file per language, like {@code en: file:../data/resume.json}
 */
@Validated
@ConfigurationProperties(prefix = "portfolio.resume")
public record ResumeProperties(@NotEmpty Map<ContentLanguage, Path> files) {
}
