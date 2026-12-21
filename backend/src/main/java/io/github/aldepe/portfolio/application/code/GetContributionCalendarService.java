package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.util.Objects;
import java.util.Optional;

public class GetContributionCalendarService implements GetContributionCalendarUseCase {

    private final CodeHostingSource source;

    public GetContributionCalendarService(CodeHostingSource source) {
        this.source = Objects.requireNonNull(source);
    }

    @Override
    public Optional<ContributionCalendar> getContributionCalendar() {
        return source.contributionCalendar();
    }
}
