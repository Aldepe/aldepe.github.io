package io.github.aldepe.portfolio.infrastructure.linkedin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import io.github.aldepe.portfolio.domain.post.Post;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;

class LinkedInSnapshotArchiveTest {

    private static final String PAGE = "https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=MEMBER_SHARE_INFO&start=";

    private MockRestServiceServer server;
    private LinkedInSnapshotArchive archive;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.linkedin.com");
        server = MockRestServiceServer.bindTo(builder).build();
        LinkedInApi api = HttpServiceProxyFactory.builderFor(RestClientAdapter.create(builder.build()))
                .build()
                .createClient(LinkedInApi.class);
        archive = new LinkedInSnapshotArchive(api, Set.of("PUBLIC"));
    }

    @Test
    void readsEveryPageUntilThereIsNoNextOne() {
        server.expect(requestTo(PAGE + 0))
                .andExpect(header("Linkedin-Version", "202312"))
                .andRespond(withSuccess(new ClassPathResource("linkedin/snapshot-page-0.json"), MediaType.APPLICATION_JSON));
        server.expect(requestTo(PAGE + 1))
                .andRespond(withSuccess(new ClassPathResource("linkedin/snapshot-page-1.json"), MediaType.APPLICATION_JSON));

        List<Post> posts = archive.readAll();

        assertThat(posts).hasSize(2);
        assertThat(posts.get(0).publishedAt()).isEqualTo(Instant.parse("2026-11-02T09:15:00Z"));
        assertThat(posts.get(0).text()).isEqualTo("Happy to share my new project.");
        assertThat(posts.get(0).publiclyVisible()).isTrue();
        assertThat(posts.get(1).publiclyVisible()).isFalse();
        server.verify();
    }

    @Test
    void stopsWhenLinkedInSaysThereIsNoMoreData() {
        server.expect(requestTo(PAGE + 0))
                .andRespond(withSuccess(new ClassPathResource("linkedin/snapshot-page-0.json"), MediaType.APPLICATION_JSON));
        server.expect(requestTo(PAGE + 1)).andRespond(withStatus(HttpStatus.NOT_FOUND));

        assertThat(archive.readAll()).hasSize(1);
        server.verify();
    }

    @Test
    void explainsWhatToDoWhenTheTokenHasExpired() {
        server.expect(requestTo(PAGE + 0)).andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        assertThatThrownBy(archive::readAll).hasMessageContaining("LINKEDIN_TOKEN");
    }
}
