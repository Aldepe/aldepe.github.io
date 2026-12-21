package io.github.aldepe.portfolio.infrastructure.config;

import jakarta.validation.constraints.NotNull;
import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "portfolio.resume")
public record ResumeProperties(@NotNull Path file) {
}
