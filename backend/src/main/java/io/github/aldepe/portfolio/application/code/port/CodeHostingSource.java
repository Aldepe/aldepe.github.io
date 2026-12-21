package io.github.aldepe.portfolio.application.code.port;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Where my public code lives. Today it is GitHub, but the use cases do not know that.
 * Every method throws CodeHostingUnavailableException if the data cannot be read.
 */
public interface CodeHostingSource {

    List<CodeRepository> publicRepositories();

    /**
     * Bytes of code per language in one repository.
     */
    Map<String, Long> languagesOf(String repositoryName);

    /**
     * My latest commits across public repositories, newest first.
     */
    List<CodeCommit> recentCommits(int limit);

    /**
     * Contributions per day over the last year. Empty if the source cannot provide it,
     * for example when there is no access token.
     */
    Optional<ContributionCalendar> contributionCalendar();
}
