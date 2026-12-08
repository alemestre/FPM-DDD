import { Component, input } from '@angular/core';

@Component({
    selector: 'app-spinner-center',
    templateUrl: './spinner-center.component.html'
})
export class SpinnerCenterComponent {
    public readonly text = input<string>();
}
