import { CommonModule, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AccountService } from '../../../core/account/account.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiErrorResponse } from '../../properties/models/property.model';

type ImageAssetMeta = {
  name: string;
  sizeLabel: string;
};

@Component({
  selector: 'app-account-profile-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './account-profile-page.component.html',
  styleUrl: './account-profile-page.component.scss'
})
export class AccountProfilePageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly formBuilder = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly accountService = inject(AccountService);

  private readonly currentUserSnapshot = this.authService.currentUser();
  readonly form = this.formBuilder.group({
    firstName: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.firstName ?? '', [Validators.required, Validators.maxLength(80)]),
    lastName: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.lastName ?? '', [Validators.required, Validators.maxLength(80)]),
    email: this.formBuilder.nonNullable.control({ value: this.currentUserSnapshot?.email ?? '', disabled: true }),
    phoneNumber: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.phoneNumber ?? '', [Validators.maxLength(32)]),
    whatsAppNumber: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.whatsAppNumber ?? '', [Validators.maxLength(32)]),
    position: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.position ?? '', [Validators.maxLength(120)]),
    linkedInUrl: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.linkedInUrl ?? '', [Validators.maxLength(500)]),
    avatarUrl: this.formBuilder.nonNullable.control(this.currentUserSnapshot?.avatarUrl ?? '', [Validators.maxLength(500)])
  });
  readonly avatarEditorControl = this.formBuilder.nonNullable.control(this.currentUserSnapshot?.avatarUrl ?? '', [Validators.maxLength(500)]);

  isSaving = false;
  isAvatarEditorOpen = false;
  errorMessage = '';
  successMessage = '';
  avatarErrorMessage = '';

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.accountService.updateProfile({
      firstName: this.form.controls.firstName.value,
      lastName: this.form.controls.lastName.value,
      phoneNumber: this.form.controls.phoneNumber.value,
      whatsAppNumber: this.form.controls.whatsAppNumber.value,
      position: this.form.controls.position.value,
      linkedInUrl: this.form.controls.linkedInUrl.value,
      avatarUrl: this.form.controls.avatarUrl.value
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Profile details updated.';
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        const apiError = error.error as ApiErrorResponse | undefined;
        this.errorMessage = apiError?.message ?? 'Could not update profile details.';
      }
    });
  }

  async applyAvatarEditor(): Promise<void> {
    this.avatarEditorControl.markAsTouched();
    this.avatarErrorMessage = '';

    const isAvatarValid = await this.validateAvatarControl();
    if (!isAvatarValid || this.avatarEditorControl.hasError('maxlength')) {
      return;
    }

    this.form.controls.avatarUrl.setValue(this.avatarEditorControl.value.trim());
    this.form.controls.avatarUrl.markAsDirty();
    this.closeAvatarEditor();
  }

  fieldError(fieldName: 'firstName' | 'lastName' | 'phoneNumber' | 'whatsAppNumber' | 'position' | 'linkedInUrl'): string {
    const control = this.form.controls[fieldName];
    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required.';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    return '';
  }

  avatarFieldError(): string {
    const control = this.avatarEditorControl;

    if (this.avatarErrorMessage) {
      return this.avatarErrorMessage;
    }

    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    if (control.errors['imageLoad']) {
      return 'Image could not be loaded from this URL.';
    }

    return '';
  }

  positionLabel(): string {
    return this.form.controls.position.value.trim() || '-';
  }

  profileDisplayName(): string {
    const firstName = this.form.controls.firstName.value.trim();
    const lastName = this.form.controls.lastName.value.trim();
    const fullName = `${firstName} ${lastName}`.trim();

    return fullName || this.authService.currentUser()?.displayName || '-';
  }

  initials(): string {
    const fullName = this.profileDisplayName().trim();
    if (!fullName) {
      return '--';
    }

    return fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  avatarImageUrl(): string {
    return this.form.controls.avatarUrl.value.trim();
  }

  hasAvatarImage(): boolean {
    return !!this.avatarImageUrl();
  }

  editorAvatarUrl(): string {
    return this.avatarEditorControl.value.trim();
  }

  hasEditorAvatarImage(): boolean {
    return !!this.editorAvatarUrl();
  }

  openAvatarEditor(): void {
    this.avatarEditorControl.setValue(this.form.controls.avatarUrl.value);
    this.avatarEditorControl.markAsPristine();
    this.avatarEditorControl.markAsUntouched();
    this.isAvatarEditorOpen = true;
    this.avatarErrorMessage = '';
    this.toggleDocumentScroll(true);
  }

  closeAvatarEditor(): void {
    this.isAvatarEditorOpen = false;
    this.toggleDocumentScroll(false);
  }

  avatarImageMeta(): ImageAssetMeta | null {
    return this.createRemoteMeta(this.avatarEditorControl.value);
  }

  removeAvatar(): void {
    this.avatarEditorControl.setValue('');
    this.form.controls.avatarUrl.setValue('');
    this.form.controls.avatarUrl.markAsDirty();
    this.avatarErrorMessage = '';
    this.closeAvatarEditor();
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isAvatarEditorOpen) {
      this.closeAvatarEditor();
    }
  }

  private async validateAvatarControl(): Promise<boolean> {
    const control = this.avatarEditorControl;
    const avatarUrl = control.value.trim();

    if (!avatarUrl) {
      this.clearImageLoadError(control);
      return true;
    }

    const isLoadable = await this.canLoadImage(avatarUrl);
    if (isLoadable) {
      this.clearImageLoadError(control);
      return true;
    }

    this.setImageLoadError(control);
    return false;
  }

  private setImageLoadError(control: typeof this.form.controls.avatarUrl): void {
    control.setErrors({
      ...(control.errors ?? {}),
      imageLoad: true
    });
  }

  private clearImageLoadError(control: typeof this.form.controls.avatarUrl): void {
    if (!control.errors?.['imageLoad']) {
      return;
    }

    const { imageLoad, ...remainingErrors } = control.errors;
    void imageLoad;
    control.setErrors(Object.keys(remainingErrors).length ? remainingErrors : null);
  }

  private createRemoteMeta(imageUrl: string): ImageAssetMeta | null {
    const normalizedUrl = imageUrl.trim();
    if (!normalizedUrl) {
      return null;
    }

    try {
      const parsedUrl = new URL(normalizedUrl);
      const fileName = parsedUrl.pathname.split('/').filter(Boolean).pop() || parsedUrl.hostname;
      return {
        name: decodeURIComponent(fileName),
        sizeLabel: '-'
      };
    } catch {
      return {
        name: 'Manual URL',
        sizeLabel: '-'
      };
    }
  }

  private canLoadImage(imageUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      const image = new Image();
      let settled = false;

      const finalize = (result: boolean) => {
        if (settled) {
          return;
        }

        settled = true;
        window.clearTimeout(timeoutId);
        image.onload = null;
        image.onerror = null;
        resolve(result);
      };

      const timeoutId = window.setTimeout(() => finalize(false), 5000);

      image.onload = () => finalize(true);
      image.onerror = () => finalize(false);
      image.src = imageUrl;
    });
  }

  private toggleDocumentScroll(shouldLock: boolean): void {
    this.document.body.style.overflow = shouldLock ? 'hidden' : '';
  }
}
