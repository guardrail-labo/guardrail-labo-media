import { getCollection } from 'astro:content';

export async function getArticlesInReadingOrder() {
  const articles = await getCollection('articles');
  return articles.sort((a, b) => {
    const aOrder = a.data.seriesOrder ?? Infinity;
    const bOrder = b.data.seriesOrder ?? Infinity;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id, 'en');
  });
}
