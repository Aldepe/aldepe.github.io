package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.LanguageBreakdown;
import io.github.aldepe.portfolio.domain.code.LanguageShare;
import java.util.List;
import java.util.Objects;

/**
 * Adds up the languages of all my own active repositories.
 */
public class GetLanguageBreakdownService implements GetLanguageBreakdownUseCase {

    private final CodeHostingSource source;
    private final double minimumPercent;

    public GetLanguageBreakdownService(CodeHostingSource source, double minimumPercent) {
        this.source = Objects.requireNonNull(source);
        this.minimumPercent = minimumPercent;
    }

    @Override
    public List<LanguageShare> getLanguageBreakdown() {
        LanguageBreakdown breakdown = new LanguageBreakdown();
        source.publicRepositories().stream()
                .filter(CodeRepository::isOwnActiveWork)
                .forEach(repo -> breakdown.add(source.languagesOf(repo.name())));
        return breakdown.shares(minimumPercent);
    }
}
