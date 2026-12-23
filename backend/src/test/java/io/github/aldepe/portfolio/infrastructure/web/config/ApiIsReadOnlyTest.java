package io.github.aldepe.portfolio.infrastructure.web.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * The API has no login because everything in it is public and nothing can be changed.
 * This test fails if someone adds an endpoint that writes, so that access is thought about first.
 */
@SpringBootTest
class ApiIsReadOnlyTest {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    @Test
    void everyApiEndpointOnlyReads() {
        var api = mappings.getHandlerMethods().keySet().stream()
                .filter(mapping -> mapping.getPatternValues().stream().anyMatch(path -> path.startsWith("/api/")))
                .toList();

        assertThat(api).isNotEmpty();
        assertThat(api).allSatisfy(mapping ->
                assertThat(mapping.getMethodsCondition().getMethods()).containsExactly(RequestMethod.GET));
    }
}
