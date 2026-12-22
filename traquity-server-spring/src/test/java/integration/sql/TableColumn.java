package integration.sql;

public record TableColumn(String name, boolean nullable, String dataType, Long maximumLength) { }
