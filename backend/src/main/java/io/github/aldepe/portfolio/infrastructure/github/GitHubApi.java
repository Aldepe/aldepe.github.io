package io.github.aldepe.portfolio.infrastructure.github;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.service.annotation.GetExchange;
import org.springframework.web.service.annotation.HttpExchange;
import org.springframework.web.service.annotation.PostExchange;

/**
 * The GitHub REST endpoints this app uses. Spring builds the implementation.
 */
@HttpExchange(accept = "application/vnd.github+json")
public interface GitHubApi {

    @GetExchange("/users/{username}/repos?type=owner&sort=pushed&per_page=100")
    List<GitHubRepositoryJson> repositories(@PathVariable String username);

    @GetExchange("/repos/{owner}/{repository}/languages")
    Map<String, Long> languages(@PathVariable String owner, @PathVariable String repository);

    @GetExchange("/search/commits?sort=author-date&order=desc")
    GitHubCommitSearchJson searchCommits(@RequestParam("q") String query, @RequestParam("per_page") int perPage);

    @PostExchange("/graphql")
    GitHubCalendarJson contributionCalendar(@RequestBody GitHubGraphQlRequest request);
}
