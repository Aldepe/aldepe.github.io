package io.github.aldepe.portfolio.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.nio.file.Path;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * @param token optional. Without it GitHub allows 60 calls per hour.
 * @param featured repositories to show, in this order. Empty means "the most recent ones".
 * @param snapshotFile where the last good data is saved, used when GitHub is not available
 * @param descriptionsFile my own descriptions of the repositories, in each language
 */
@Validated
@ConfigurationProperties(prefix = "portfolio.github")
public record GitHubProperties(
        @DefaultValue("https://api.github.com") URI baseUrl,
        @NotBlank String username,
        String token,
        @DefaultValue List<String> featured,
        @DefaultValue("6") int recentLimit,
        @DefaultValue("1.0") double languageMinimumPercent,
        @DefaultValue("10") int recentCommitsLimit,
        @NotNull Path snapshotFile,
        @NotNull Path descriptionsFile) {

    public boolean hasToken() {
        return token != null && !token.isBlank();
    }
}
