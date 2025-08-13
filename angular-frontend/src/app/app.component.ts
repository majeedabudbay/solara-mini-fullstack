import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { WebSocketService } from './core/websocket.service';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, MatToolbarModule, MatButtonModule, MatIconModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  private readonly webSocketService = inject(WebSocketService);
  readonly themeService = inject(ThemeService);

  isMobileView = false;
  title = 'angular-frontend';

  ngOnInit(): void {
    this.webSocketService.connect();

    this.checkMobileView();

    window.addEventListener('resize', () => this.checkMobileView());
  }

  private checkMobileView(): void {
    this.isMobileView = window.innerWidth <= 768;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}