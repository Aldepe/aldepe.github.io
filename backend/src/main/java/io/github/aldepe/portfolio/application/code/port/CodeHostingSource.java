package io.github.aldepe.portfolio.application.code.port;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.util.List;
import java.util.Map;

/**
 * Where my public repositories live. Today it is GitHub, but the use cases do not know that.
 */
public interface CodeHostingSource {

    /**
     * @throws CodeHostingUnavailableException if the data cannot be read
     */
    List<CodeRepository> publicRepositories();

    /**
     * Bytes of code per language in one repository.
     */
    Map<String, Long> languagesOf(String repositoryName);
}
