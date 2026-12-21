package io.github.aldepe.portfolio.application.post;

import io.github.aldepe.portfolio.domain.post.Post;
import java.util.List;

public interface GetRecentPostsUseCase {

    List<Post> getRecentPosts();
}
