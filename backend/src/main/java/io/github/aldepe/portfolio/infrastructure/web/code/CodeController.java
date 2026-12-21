package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.application.code.GetContributionCalendarUseCase;
import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownUseCase;
import io.github.aldepe.portfolio.application.code.GetRecentCommitsUseCase;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.infrastructure.web.config.LanguageParameter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@Tag(name = "Code", description = "My public repositories and activity")
@RestController
@RequestMapping(path = "/api/{version}/code", produces = MediaType.APPLICATION_JSON_VALUE)
class CodeController {

    private final GetFeaturedRepositoriesUseCase featuredRepositories;
    private final GetLanguageBreakdownUseCase languageBreakdown;
    private final GetRecentCommitsUseCase recentCommits;
    private final GetContributionCalendarUseCase contributionCalendar;

    CodeController(GetFeaturedRepositoriesUseCase featuredRepositories,
            GetLanguageBreakdownUseCase languageBreakdown,
            GetRecentCommitsUseCase recentCommits,
            GetContributionCalendarUseCase contributionCalendar) {
        this.featuredRepositories = featuredRepositories;
        this.languageBreakdown = languageBreakdown;
        this.recentCommits = recentCommits;
        this.contributionCalendar = contributionCalendar;
    }

    @Operation(summary = "Repositories I want to highlight, in my chosen order")
    @GetMapping(path = "/repositories", version = "v1")
    List<RepositoryResponse> repositories(
            @LanguageParameter @RequestParam(name = "lang", defaultValue = "en") ContentLanguage language) {
        return featuredRepositories.getFeaturedRepositories(language).stream().map(RepositoryResponse::from).toList();
    }

    @Operation(summary = "Share of code per language across my own repositories",
            description = "Small languages are grouped as \"Other\".")
    @GetMapping(path = "/languages", version = "v1")
    List<LanguageShareResponse> languages() {
        return languageBreakdown.getLanguageBreakdown().stream().map(LanguageShareResponse::from).toList();
    }

    @Operation(summary = "My latest commits in public repositories, newest first")
    @GetMapping(path = "/commits", version = "v1")
    List<CommitResponse> commits() {
        return recentCommits.getRecentCommits().stream().map(CommitResponse::from).toList();
    }

    @Operation(summary = "Contributions per day over the last year, with streak and best day")
    @ApiResponse(responseCode = "404", description = "The calendar is not available, for example without a GitHub token")
    @GetMapping(path = "/contributions", version = "v1")
    ContributionsResponse contributions() {
        return contributionCalendar.getContributionCalendar()
                .map(ContributionsResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "The contribution calendar is not available"));
    }
}
