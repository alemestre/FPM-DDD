import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableBelowComponent } from './table-below.component';

describe('TableBelowComponent', () => {
    let fixture: ComponentFixture<TableBelowComponent>;

    const render = (totalCount: number, currentPage: number) => {
        fixture = TestBed.createComponent(TableBelowComponent);
        fixture.componentRef.setInput('totalCount$$', totalCount);
        fixture.componentRef.setInput('currentPage$$', currentPage);
        fixture.componentRef.setInput('currentPerPage$$', 10);
        fixture.detectChanges();
    };

    const button = (label: string) =>
        [
            ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
                'button.page-link',
            ),
        ].find((candidate) => candidate.textContent?.includes(label));

    it('désactive Précédent et Suivant quand il n’y a aucun résultat', () => {
        render(0, 1);
        expect(button('Précédent')?.disabled).toBe(true);
        expect(button('Suivant')?.disabled).toBe(true);
    });

    it('désactive Suivant sur la dernière page', () => {
        render(25, 3);
        expect(button('Précédent')?.disabled).toBe(false);
        expect(button('Suivant')?.disabled).toBe(true);
    });

    it('active Suivant quand une page suit', () => {
        render(25, 1);
        expect(button('Précédent')?.disabled).toBe(true);
        expect(button('Suivant')?.disabled).toBe(false);
    });
});
