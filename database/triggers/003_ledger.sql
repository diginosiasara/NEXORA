-- Libro de puntos inmutable: sin UPDATE y solo DELETE durante el borrado de cuenta (nx_pkg_security.g_erasing).
-- Complementar con privilegios: el esquema de aplicación no debe tener UPDATE/DELETE sobre NX_POINTS_LEDGER.
create or replace trigger nx_trg_ledger_immutable
before update or delete on nx_points_ledger for each row
begin
  if updating or not nx_pkg_security.g_erasing then
    raise_application_error(-20010, 'El libro de puntos es inmutable');
  end if;
end;
/
