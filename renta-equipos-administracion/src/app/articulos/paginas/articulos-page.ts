import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catalogArticlesMock, type CatalogArticle } from '../../mock/catalog-articles.mock';

@Component({
  imports: [RouterLink],
  selector: 'app-articulos-page',
  standalone: true,
  templateUrl: './articulos-page.html',
})
export class ArticulosPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  protected readonly catalogArticles = signal<CatalogArticle[]>(catalogArticlesMock);
  protected readonly detailArticle = signal<CatalogArticle | null>(catalogArticlesMock[0] ?? null);
  protected readonly detailImageIndex = signal(0);
  protected readonly adjustmentQuantity = signal(1);
  protected readonly maintenanceQuantity = signal(1);

  protected moveCatalogImage(articleId: string, direction: -1 | 1): void {
    this.catalogArticles.update((articles) =>
      articles.map((article) =>
        article.id === articleId
          ? { ...article, imageIndex: (article.imageIndex + direction + 3) % 3 }
          : article,
      ),
    );
  }

  protected openArticleDetails(article: CatalogArticle): void {
    this.detailArticle.set(article);
    this.detailImageIndex.set(0);
  }

  protected moveDetailImage(imageIndex: number): void {
    this.detailImageIndex.set(imageIndex);
  }

  protected changeAdjustmentQuantity(amount: -1 | 1): void {
    this.adjustmentQuantity.update((quantity) => Math.max(1, quantity + amount));
  }

  protected changeMaintenanceQuantity(amount: -1 | 1): void {
    this.maintenanceQuantity.update((quantity) => Math.max(1, quantity + amount));
  }
}
