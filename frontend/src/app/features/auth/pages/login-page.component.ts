import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiErrorResponse } from '../../properties/models/property.model';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class LoginPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.formBuilder.group({
    email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email, Validators.maxLength(190)]),
    password: this.formBuilder.nonNullable.control('', [Validators.required, Validators.minLength(8), Validators.maxLength(120)])
  });

  isSubmitting = false;
  errorMessage = '';

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService.login({
      email: this.form.controls.email.value,
      password: this.form.controls.password.value
    }).subscribe({
      next: () => {
        void this.router.navigate(['/properties']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        const apiError = error.error as ApiErrorResponse | undefined;
        this.errorMessage = apiError?.message ?? 'Could not sign in. Please try again.';
      }
    });
  }

  fieldError(fieldName: 'email' | 'password'): string {
    const control = this.form.controls[fieldName];
    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required.';
    }

    if (control.errors['email']) {
      return 'Provide a valid email address.';
    }

    if (control.errors['minlength']) {
      return 'Password must contain at least 8 characters.';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    return '';
  }
}
