package io.github.aldepe.portfolio.infrastructure.github;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.headerDoesNotExist;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class ETagCacheInterceptorTest {

    private static final String URL = "https://api.github.com/repos/me/demo/languages";

    private MockRestServiceServer server;
    private RestClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().requestInterceptor(new ETagCacheInterceptor());
        server = MockRestServiceServer.bindTo(builder).build();
        client = builder.build();
    }

    @Test
    void reusesTheStoredBodyWhenNothingChanged() {
        server.expect(requestTo(URL))
                .andExpect(headerDoesNotExist(HttpHeaders.IF_NONE_MATCH))
                .andRespond(withSuccess("{\"Java\":100}", MediaType.APPLICATION_JSON).header(HttpHeaders.ETAG, "\"abc\""));
        server.expect(requestTo(URL))
                .andExpect(header(HttpHeaders.IF_NONE_MATCH, "\"abc\""))
                .andRespond(withStatus(HttpStatus.NOT_MODIFIED));

        String first = client.get().uri(URL).retrieve().body(String.class);
        String second = client.get().uri(URL).retrieve().body(String.class);

        assertThat(second).isEqualTo(first).isEqualTo("{\"Java\":100}");
        server.verify();
    }

    @Test
    void replacesTheStoredBodyWhenTheResourceChanged() {
        server.expect(requestTo(URL))
                .andRespond(withSuccess("{\"Java\":100}", MediaType.APPLICATION_JSON).header(HttpHeaders.ETAG, "\"v1\""));
        server.expect(ExpectedCount.once(), requestTo(URL))
                .andExpect(header(HttpHeaders.IF_NONE_MATCH, "\"v1\""))
                .andRespond(withSuccess("{\"Java\":200}", MediaType.APPLICATION_JSON).header(HttpHeaders.ETAG, "\"v2\""));

        client.get().uri(URL).retrieve().body(String.class);
        String second = client.get().uri(URL).retrieve().body(String.class);

        assertThat(second).isEqualTo("{\"Java\":200}");
    }
}
