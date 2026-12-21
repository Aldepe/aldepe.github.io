package io.github.aldepe.portfolio.infrastructure.github;

import java.util.Map;

public record GitHubGraphQlRequest(String query, Map<String, Object> variables) {

    static final String CONTRIBUTION_CALENDAR = """
            query($login: String!) {
              user(login: $login) {
                contributionsCollection {
                  contributionCalendar {
                    weeks { contributionDays { date contributionCount } }
                  }
                }
              }
            }
            """;

    static GitHubGraphQlRequest contributionCalendar(String login) {
        return new GitHubGraphQlRequest(CONTRIBUTION_CALENDAR, Map.of("login", login));
    }
}
