package io.github.aldepe.portfolio.infrastructure.web.code;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import io.github.aldepe.portfolio.application.code.GetContributionCalendarUseCase;
import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownUseCase;
import io.github.aldepe.portfolio.application.code.GetRecentCommitsUseCase;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import io.github.aldepe.portfolio.domain.code.ContributionDay;
import io.github.aldepe.portfolio.domain.code.LanguageShare;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.net.URI;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(CodeController.class)
class CodeControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private GetFeaturedRepositoriesUseCase featuredRepositories;

    @MockitoBean
    private GetLanguageBreakdownUseCase languageBreakdown;

    @MockitoBean
    private GetRecentCommitsUseCase recentCommits;

    @MockitoBean
    private GetContributionCalendarUseCase contributionCalendar;

    @Test
    void returnsFeaturedRepositories() {
        given(featuredRepositories.getFeaturedRepositories(ContentLanguage.EN)).willReturn(List.of(new CodeRepository(
                "workout-api", "Workout API", URI.create("https://github.com/Aldepe/workout-api"), "Python",
                3, 1, Instant.parse("2026-12-18T17:09:14Z"), List.of("django"), false, false)));

        var response = mvc.get().uri("/api/v1/code/repositories").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$[0].name").isEqualTo("workout-api");
        assertThat(response).bodyJson().extractingPath("$[0].lastPush").isEqualTo("2026-12-18T17:09:14Z");
    }

    @Test
    void returnsServiceUnavailableWhenGitHubCannotBeReached() {
        given(featuredRepositories.getFeaturedRepositories(ContentLanguage.EN))
                .willThrow(new CodeHostingUnavailableException("down", null));

        var response = mvc.get().uri("/api/v1/code/repositories").exchange();

        assertThat(response).hasStatus(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response).bodyJson().extractingPath("$.title").isEqualTo("Repository data not available");
    }

    @Test
    void returnsRecentCommitsWithTheirTitle() {
        given(recentCommits.getRecentCommits()).willReturn(List.of(new CodeCommit("demo",
                "feat: add login\n\nDetails", URI.create("https://github.com/me/demo/commit/1"),
                Instant.parse("2026-12-21T10:00:00Z"))));

        var response = mvc.get().uri("/api/v1/code/commits").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$[0].title").isEqualTo("feat: add login");
    }

    @Test
    void returnsContributionsWithTheirHighlights() {
        LocalDate monday = LocalDate.of(2026, 12, 7);
        given(contributionCalendar.getContributionCalendar()).willReturn(Optional.of(new ContributionCalendar(List.of(
                new ContributionDay(monday, 2), new ContributionDay(monday.plusDays(1), 5)))));

        var response = mvc.get().uri("/api/v1/code/contributions").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$.total").isEqualTo(7);
        assertThat(response).bodyJson().extractingPath("$.longestStreak.days").isEqualTo(2);
        assertThat(response).bodyJson().extractingPath("$.bestDay.date").isEqualTo("2026-12-08");
        assertThat(response).bodyJson().extractingPath("$.favoriteWeekday").isEqualTo("TUESDAY");
    }

    @Test
    void answersNotFoundWhenThereIsNoCalendar() {
        given(contributionCalendar.getContributionCalendar()).willReturn(Optional.empty());

        var response = mvc.get().uri("/api/v1/code/contributions").exchange();

        assertThat(response).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(response).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void returnsLanguageShares() {
        given(languageBreakdown.getLanguageBreakdown())
                .willReturn(List.of(new LanguageShare("Java", 800, 80.0), new LanguageShare("Other", 200, 20.0)));

        var response = mvc.get().uri("/api/v1/code/languages").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$[0].language").isEqualTo("Java");
        assertThat(response).bodyJson().extractingPath("$[0].percent").isEqualTo(80.0);
    }
}
