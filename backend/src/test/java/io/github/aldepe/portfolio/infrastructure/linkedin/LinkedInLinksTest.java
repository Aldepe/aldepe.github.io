package io.github.aldepe.portfolio.infrastructure.linkedin;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import org.junit.jupiter.api.Test;

class LinkedInLinksTest {

    @Test
    void readsTheUrnOfAFeedLink() {
        assertThat(LinkedInLinks.embedUrlFor("https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A123"))
                .contains(URI.create("https://www.linkedin.com/embed/feed/update/urn:li:share:123"));
    }

    @Test
    void readsTheActivityIdOfACopiedLink() {
        assertThat(LinkedInLinks.embedUrlFor("https://www.linkedin.com/posts/alvaro_new-site-activity-456-AbCd"))
                .contains(URI.create("https://www.linkedin.com/embed/feed/update/urn:li:activity:456"));
    }

    @Test
    void returnsNothingForOtherLinks() {
        assertThat(LinkedInLinks.embedUrlFor("https://example.com/post")).isEmpty();
        assertThat(LinkedInLinks.embedUrlFor(null)).isEmpty();
    }
}
