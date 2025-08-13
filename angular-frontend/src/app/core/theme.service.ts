import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type Theme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private darkMode = new BehaviorSubject<boolean>(false);
  public darkMode$ = this.darkMode.asObservable();

  constructor() {
    // Load saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      this.darkMode.next(savedTheme === 'dark');
      console.log('Loaded saved theme:', savedTheme);
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.darkMode.next(prefersDark);
      console.log('Using system preference:', prefersDark ? 'dark' : 'light');
    }
    
    this.applyTheme();
  }

  toggleTheme(): void {
    const current = this.darkMode.value;
    const newTheme = !current;
    console.log('Toggling theme from', current ? 'dark' : 'light', 'to', newTheme ? 'dark' : 'light');
    
    this.darkMode.next(newTheme);
    this.applyTheme();
    
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
    console.log('Theme saved to localStorage:', newTheme ? 'dark' : 'light');
  }

  private applyTheme(): void {
    const isDark = this.darkMode.value;
    console.log('Applying theme:', isDark ? 'dark' : 'light');
    
    document.body.classList.remove('light-theme', 'dark-theme');
    
    document.body.classList.add(isDark ? 'dark-theme' : 'light-theme');
    
    document.body.classList.toggle('mat-app-background', true);
    document.body.classList.toggle('mat-app-background-dark', isDark);
    
    console.log('Body classes after theme change:', document.body.className);
  }

  get isDarkMode(): boolean {
    return this.darkMode.value;
  }
}