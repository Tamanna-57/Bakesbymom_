import { StoryLetter, StoryMenu, StoryKitchen } from '../sections/story';
import { Layout } from './Layout';

/** Our story, short: a letter from Mom, her kitchen with the cakes in the case, and her promises as a menu card. */
export function AboutPage() {
  return (
    <Layout path="/about">
      <StoryLetter />
      <StoryKitchen />
      <StoryMenu />
    </Layout>
  );
}
