import { describe, expect, it } from 'vitest';
import { projects } from '@/data/projectsData';

describe('project showcase data', () => {
  // The hover videos were Cloudinary player *pages*, which a <video> element cannot play.
  it.each(projects.map((p) => [p.title, p.video]))('%s has a direct video file', (_title, video) => {
    expect(video).toMatch(/^https:\/\/res\.cloudinary\.com\/dyvv2furt\/video\/upload\/\w+\.mp4$/);
  });

  it('does not link to the expired domains', () => {
    for (const { link } of projects) expect(link).not.toMatch(/makeyou\.online|arpufrl\.org/);
  });
});
