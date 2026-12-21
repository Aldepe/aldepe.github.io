package io.github.aldepe.portfolio.infrastructure.web.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
class OpenApiDocsTest {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void documentsTheResumeEndpointWithItsVersionInThePath() {
        var response = mvc.get().uri("/v3/api-docs").exchange();

        assertThat(response).hasStatusOk();
        assertThat(response).bodyJson().extractingPath("$.paths['/api/v1/resume'].get.summary")
                .isEqualTo("Get the full CV");
        assertThat(response).bodyJson().extractingPath("$.paths['/api/v1/resume'].get.responses['503']")
                .isNotNull();
    }

    @Test
    void documentsTheLanguagesTheResumeCanBeAskedIn() {
        var response = mvc.get().uri("/v3/api-docs").exchange();

        assertThat(response).bodyJson()
                .extractingPath("$.paths['/api/v1/resume'].get.parameters[?(@.name == 'lang')].schema.enum[*]")
                .asArray().containsExactly("en", "ca", "es");
    }

    @Test
    void servesSwaggerUi() {
        var response = mvc.get().uri("/swagger-ui/index.html").exchange();

        assertThat(response).hasStatusOk();
    }
}
