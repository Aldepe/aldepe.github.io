package io.github.aldepe.portfolio.application.code.port;

import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.util.Optional;

/**
 * Descriptions of my repositories written by me in each language.
 * GitHub only keeps one description per repository.
 */
public interface RepositoryDescriptions {

    Optional<String> describe(String repositoryName, ContentLanguage language);
}
