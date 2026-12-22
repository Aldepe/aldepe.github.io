package io.github.aldepe.portfolio.infrastructure.linkedin;

import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.service.annotation.GetExchange;
import org.springframework.web.service.annotation.HttpExchange;

/**
 * The Member Data Portability endpoint this app uses. Spring builds the implementation.
 * LinkedIn only accepts version 202312 for it.
 */
@HttpExchange(accept = "application/json", headers = "Linkedin-Version=202312")
public interface LinkedInApi {

    @GetExchange("/rest/memberSnapshotData?q=criteria")
    LinkedInSnapshotJson snapshot(@RequestParam("domain") String domain, @RequestParam("start") int start);
}
