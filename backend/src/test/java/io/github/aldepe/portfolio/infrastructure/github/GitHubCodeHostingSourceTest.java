package io.github.aldepe.portfolio.infrastructure.github;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;

class GitHubCodeHostingSourceTest {

    private MockRestServiceServer server;
    private GitHubCodeHostingSource source;
    private GitHubCodeHostingSource sourceWithoutToken;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.github.com");
        server = MockRestServiceServer.bindTo(builder).build();
        GitHubApi api = HttpServiceProxyFactory.builderFor(RestClientAdapter.create(builder.build()))
                .build()
                .createClient(GitHubApi.class);
        source = new GitHubCodeHostingSource(api, "Aldepe", true);
        sourceWithoutToken = new GitHubCodeHostingSource(api, "Aldepe", false);
    }

    @Test
    void readsRepositoriesFromTheGitHubFormat() {
        server.expect(requestTo("https://api.github.com/users/Aldepe/repos?type=owner&sort=pushed&per_page=100"))
                .andExpect(header("Accept", "application/vnd.github+json"))
                .andRespond(withSuccess(new ClassPathResource("github/repos.json"), MediaType.APPLICATION_JSON));

        List<CodeRepository> repositories = source.publicRepositories();

        assertThat(repositories).hasSize(2);
        CodeRepository first = repositories.get(0);
        assertThat(first.name()).isEqualTo("workout-api");
        assertThat(first.stars()).isEqualTo(3);
        assertThat(first.lastPush()).isEqualTo(Instant.parse("2026-12-18T17:09:14Z"));
        assertThat(first.topics()).containsExactly("django", "redis");
        assertThat(repositories.get(1).fork()).isTrue();
        server.verify();
    }

    @Test
    void readsRecentCommitsAndSkipsPrivateOnes() {
        server.expect(requestTo("https://api.github.com/search/commits?sort=author-date&order=desc&q=author%3AAldepe&per_page=5"))
                .andRespond(withSuccess(new ClassPathResource("github/search-commits.json"), MediaType.APPLICATION_JSON));

        List<CodeCommit> commits = source.recentCommits(5);

        assertThat(commits).hasSize(1);
        assertThat(commits.get(0).title()).isEqualTo("feat: add things");
        assertThat(commits.get(0).date()).isEqualTo(Instant.parse("2026-12-21T19:16:35Z"));
    }

    @Test
    void readsTheContributionCalendarWithGraphQl() {
        server.expect(requestTo("https://api.github.com/graphql"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.variables.login").value("Aldepe"))
                .andRespond(withSuccess(new ClassPathResource("github/calendar.json"), MediaType.APPLICATION_JSON));

        ContributionCalendar calendar = source.contributionCalendar().orElseThrow();

        assertThat(calendar.days()).hasSize(4);
        assertThat(calendar.total()).isEqualTo(33);
    }

    @Test
    void hasNoCalendarWithoutAToken() {
        assertThat(sourceWithoutToken.contributionCalendar()).isEmpty();
        server.verify();
    }

    @Test
    void treatsGraphQlErrorsAsFailures() {
        server.expect(requestTo("https://api.github.com/graphql"))
                .andRespond(withSuccess("{\"errors\":[{\"message\":\"Bad credentials\"}]}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(source::contributionCalendar).hasMessageContaining("Bad credentials");
    }

    @Test
    void readsLanguagesOfARepository() {
        server.expect(requestTo("https://api.github.com/repos/Aldepe/workout-api/languages"))
                .andRespond(withSuccess("{\"Python\": 5000, \"Dockerfile\": 120}", MediaType.APPLICATION_JSON));

        assertThat(source.languagesOf("workout-api"))
                .containsEntry("Python", 5000L)
                .containsEntry("Dockerfile", 120L);
    }
}
