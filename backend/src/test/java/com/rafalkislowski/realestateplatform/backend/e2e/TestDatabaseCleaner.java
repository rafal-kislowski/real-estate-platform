package com.rafalkislowski.realestateplatform.backend.e2e;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;

final class TestDatabaseCleaner {

	private static final String DELETE_PROPERTY_IMAGES_BY_OWNER_EMAIL = """
			DELETE property_images
			FROM property_images
			INNER JOIN properties ON property_images.property_id = properties.id
			INNER JOIN users ON properties.owner_id = users.id
			WHERE LOWER(users.email) = LOWER(?)
			""";
	private static final String DELETE_PROPERTIES_BY_OWNER_EMAIL = """
			DELETE FROM properties
			WHERE owner_id IN (
				SELECT id
				FROM users
				WHERE LOWER(email) = LOWER(?)
			)
			""";
	private static final String DELETE_USER_BY_EMAIL = """
			DELETE FROM users
			WHERE LOWER(email) = LOWER(?)
			""";

	private final SeleniumSettings settings;

	TestDatabaseCleaner(SeleniumSettings settings) {
		this.settings = settings;
	}

	void deleteUserByEmail(String email) throws SQLException {
		try (Connection connection = DriverManager.getConnection(
				settings.dbUrl(),
				settings.dbUsername(),
				settings.dbPassword())) {
			connection.setAutoCommit(false);

			try {
				execute(connection, DELETE_PROPERTY_IMAGES_BY_OWNER_EMAIL, email);
				execute(connection, DELETE_PROPERTIES_BY_OWNER_EMAIL, email);
				execute(connection, DELETE_USER_BY_EMAIL, email);
				connection.commit();
			} catch (SQLException ex) {
				connection.rollback();
				throw ex;
			}
		}
	}

	private void execute(Connection connection, String sql, String email) throws SQLException {
		try (PreparedStatement statement = connection.prepareStatement(sql)) {
			statement.setString(1, email);
			statement.executeUpdate();
		}
	}
}
