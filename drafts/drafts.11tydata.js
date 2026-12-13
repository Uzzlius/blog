// Posts in progress. Only this settings file is in git (see .gitignore); the posts themselves
// stay on your computer. The preview shows them like any other post; they are never published.
// To publish one, move it to posts/.

import posts from '../posts/posts.11tydata.js';

export default { ...posts, draft: true };
