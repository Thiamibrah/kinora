const AppError = require("../utils/AppError");

/**
 * Valide req.body, req.query ou req.params avec un schéma Zod AVANT le
 * contrôleur. Si c'est invalide : 400 avec la liste des champs fautifs.
 * Si c'est valide : les données nettoyées sont rangées dans req.valid.body
 * (ou .query / .params), que le contrôleur utilise à la place de req.body.
 *
 *   router.post("/activities", validate({ body: createActivitySchema }), controller.create);
 */
function validate(schemas) {
  return (req, res, next) => {
    req.valid = {};
    for (const part of ["params", "query", "body"]) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        const fields = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
        return next(new AppError(400, "VALIDATION_ERROR", "Certaines données sont invalides.", fields));
      }
      req.valid[part] = result.data;
    }
    next();
  };
}

module.exports = validate;
