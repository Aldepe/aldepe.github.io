package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.util.Optional;

public interface GetContributionCalendarUseCase {

    Optional<ContributionCalendar> getContributionCalendar();
}
