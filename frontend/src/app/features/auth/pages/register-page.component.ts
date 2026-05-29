import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { ApiErrorResponse } from '../../properties/models/property.model';

function matchingPasswordsValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.component.html',
  styleUrl: './register-page.component.scss'
})
export class RegisterPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.formBuilder.group(
    {
      firstName: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
      lastName: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
      email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email, Validators.maxLength(190)]),
      password: this.formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(120),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      ]),
      confirmPassword: this.formBuilder.nonNullable.control('', [Validators.required])
    },
    { validators: matchingPasswordsValidator }
  );

  isSubmitting = false;
  errorMessage = '';

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService.register({
      firstName: this.form.controls.firstName.value,
      lastName: this.form.controls.lastName.value,
      email: this.form.controls.email.value,
      password: this.form.controls.password.value
    }).subscribe({
      next: () => {
        void this.router.navigate(['/properties']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        const apiError = error.error as ApiErrorResponse | undefined;
        this.errorMessage = apiError?.message ?? 'Could not create the account. Please try again.';
      }
    });
  }

  fieldError(fieldName: 'firstName' | 'lastName' | 'email' | 'password'): string {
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

    if (control.errors['pattern']) {
      return 'Password must include uppercase, lowercase and a digit.';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    return '';
  }

  confirmPasswordError(): string {
    const control = this.form.controls.confirmPassword;

    if (!control.touched && !this.form.hasError('passwordMismatch')) {
      return '';
    }

    if (control.errors?.['required']) {
      return 'Please repeat your password.';
    }

    if (this.form.hasError('passwordMismatch')) {
      return 'Passwords must be identical.';
    }

    return '';
  }
}
