package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.RepositoryDescriptions;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Returns the repositories I chose to show, in the order I chose them.
 * If I did not choose any, it shows my most recently pushed ones.
 * Descriptions come in the asked language when I wrote one, and from GitHub when not.
 */
public class GetFeaturedRepositoriesService implements GetFeaturedRepositoriesUseCase {

    private final CodeHostingSource source;
    private final RepositoryDescriptions descriptions;
    private final List<String> featuredNames;
    private final int fallbackLimit;

    public GetFeaturedRepositoriesService(CodeHostingSource source, RepositoryDescriptions descriptions,
            List<String> featuredNames, int fallbackLimit) {
        this.source = Objects.requireNonNull(source);
        this.descriptions = Objects.requireNonNull(descriptions);
        this.featuredNames = featuredNames == null ? List.of() : List.copyOf(featuredNames);
        this.fallbackLimit = fallbackLimit;
    }

    @Override
    public List<CodeRepository> getFeaturedRepositories(ContentLanguage language) {
        List<CodeRepository> repositories = source.publicRepositories();
        List<CodeRepository> featured = featuredNames.isEmpty() ? mostRecent(repositories) : chosen(repositories);
        return featured.stream().map(repo -> translated(repo, language)).toList();
    }

    private CodeRepository translated(CodeRepository repo, ContentLanguage language) {
        return descriptions.describe(repo.name(), language)
                .map(repo::withDescription)
                .orElse(repo);
    }

    private List<CodeRepository> chosen(List<CodeRepository> repositories) {
        Map<String, CodeRepository> byName = repositories.stream()
                .collect(Collectors.toMap(repo -> repo.name().toLowerCase(), Function.identity()));
        // Names that no longer exist are skipped, so a renamed repo does not break the site.
        return featuredNames.stream()
                .map(name -> byName.get(name.toLowerCase()))
                .filter(Objects::nonNull)
                .toList();
    }

    private List<CodeRepository> mostRecent(List<CodeRepository> repositories) {
        return repositories.stream()
                .filter(CodeRepository::isOwnActiveWork)
                .sorted(Comparator.comparing(CodeRepository::lastPush,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(fallbackLimit)
                .toList();
    }
}
