package com.rafalkislowski.realestateplatform.backend.e2e;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class PropertyLifecycleSeleniumIT extends BaseSeleniumIT {

	@Test
	void adminCanEditFindAndDeletePropertySeededThroughApi() throws Exception {
		BackendApiClient apiClient = new BackendApiClient(settings);
		TestDataFactory.PropertyDraft seededPropertyDraft = TestDataFactory.newPropertyDraft();
		BackendApiClient.CreatedProperty seededProperty;
		String updatedTitle = seededPropertyDraft.title() + " Updated";

		apiClient.loginAsAdmin(settings);
		seededProperty = apiClient.createProperty(seededPropertyDraft);
		registerCleanup(() -> apiClient.deletePropertyIfPresent(seededProperty.id()));

		loginPage.open();
		loginPage.signInAsAdmin();
		appShell.waitUntilAuthenticated();

		propertyListPage.open();
		propertyListPage.searchByLocation(seededProperty.city());
		propertyListPage.waitForPropertyVisibility(seededProperty.title(), true);
		propertyListPage.openPropertyByTitle(seededProperty.title());

		propertyDetailPage.waitUntilLoaded();
		assertEquals(seededProperty.title(), propertyDetailPage.title());

		propertyDetailPage.openEditForm();
		propertyFormPage.waitUntilLoaded();
		propertyFormPage.updateTitle(updatedTitle);
		propertyFormPage.submit();

		propertyListPage.open();
		propertyListPage.searchByLocation(seededProperty.city());
		propertyListPage.waitForPropertyVisibility(updatedTitle, true);
		propertyListPage.openPropertyByTitle(updatedTitle);

		propertyDetailPage.waitUntilLoaded();
		assertEquals(updatedTitle, propertyDetailPage.title());

		propertyDetailPage.deleteProperty();
		propertyListPage.waitUntilLoaded();
		propertyListPage.searchByLocation(seededProperty.city());
		propertyListPage.waitForPropertyVisibility(updatedTitle, false);
	}
}
