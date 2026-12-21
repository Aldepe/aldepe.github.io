package io.github.aldepe.portfolio.application.post.port;

import io.github.aldepe.portfolio.domain.post.Post;
import java.util.List;

/**
 * Where the posts selected for the site are saved.
 */
public interface PostStore {

    void replaceAll(List<Post> posts);
}
