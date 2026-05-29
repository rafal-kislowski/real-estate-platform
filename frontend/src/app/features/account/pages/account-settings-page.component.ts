import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AccountService } from '../../../core/account/account.service';
import { ApiErrorResponse } from '../../properties/models/property.model';

function matchingPasswordsValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-account-settings-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './account-settings-page.component.html',
  styleUrl: './account-settings-page.component.scss'
})
export class AccountSettingsPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly accountService = inject(AccountService);

  readonly form = this.formBuilder.group(
    {
      currentPassword: this.formBuilder.nonNullable.control('', [Validators.required]),
      newPassword: this.formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(120),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      ]),
      confirmPassword: this.formBuilder.nonNullable.control('', [Validators.required])
    },
    { validators: matchingPasswordsValidator }
  );

  isSaving = false;
  errorMessage = '';
  successMessage = '';

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.accountService.updatePassword({
      currentPassword: this.form.controls.currentPassword.value,
      newPassword: this.form.controls.newPassword.value
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Password updated.';
        this.form.reset();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        const apiError = error.error as ApiErrorResponse | undefined;
        this.errorMessage = apiError?.message ?? 'Could not update password.';
      }
    });
  }

  fieldError(fieldName: 'currentPassword' | 'newPassword'): string {
    const control = this.form.controls[fieldName];
    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required.';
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
      return 'Please repeat your new password.';
    }

    if (this.form.hasError('passwordMismatch')) {
      return 'Passwords must be identical.';
    }

    return '';
  }
}
