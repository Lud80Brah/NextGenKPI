/**
 * Assistant d'adressage : convertit une adresse automate (%MW10, %M5, %MD20, %Q0.1...)
 * en adresse Modbus (type de registre + numéro + type de donnée + bit éventuel).
 *
 * La correspondance dépend du constructeur :
 *  - SCHNEIDER (M221, M241, M251, M340) : serveur Modbus natif
 *      %MWn = holding n | %MWn:Xb = bit b du holding n | %MFn = réel (holding n et n+1) | %Mn = coil n
 *  - SIEMENS S7-1200 / S7-1500 avec le bloc MB_SERVER
 *      Les holding registers pointent sur la zone MB_HOLD_REG, supposée commencer à %MW<base>.
 *      Siemens adresse la mémoire par OCTETS : %MW0 = registre 0, %MW2 = registre 1, ...
 *      %MWn = holding (n-base)/2 | %MDn (Real) = réel | %Mx.y = bit dans un holding
 *      %Qx.y = coil 8x+y | %Ix.y = entrée TOR 8x+y | %IWn = input register n/2
 */
function convertirAdresse(texte, profil, base = 0) {
  const a = String(texte).toUpperCase().replace(/\s/g, "").replace(/^%?/, "%");
  let m;

  if (profil === "schneider") {
    if ((m = a.match(/^%MW(\d+)[:.]X(\d+)$/))) {
      if (+m[2] > 15) throw new Error("Un mot contient les bits 0 à 15");
      return { type_registre: "holding", adresse: +m[1], type_donnee: "bool", bit: +m[2] };
    }
    if ((m = a.match(/^%MW(\d+)$/))) return { type_registre: "holding", adresse: +m[1], type_donnee: "int16", bit: null };
    if ((m = a.match(/^%MF(\d+)$/))) return { type_registre: "holding", adresse: +m[1], type_donnee: "float32", bit: null };
    if ((m = a.match(/^%M(\d+)$/)))  return { type_registre: "coil", adresse: +m[1], type_donnee: "bool", bit: null };
    throw new Error("Formats Schneider acceptés : %MW10, %MW10:X3, %MF20, %M5");
  }

  // ----- Siemens (MB_SERVER) -----
  const motSiemens = (n) => {
    const rel = n - base;
    if (rel < 0 || rel % 2 !== 0) {
      throw new Error(`Adresse invalide : doit être paire et ≥ ${base} (Siemens compte en octets)`);
    }
    return rel / 2;
  };

  if ((m = a.match(/^%MW(\d+)$/))) return { type_registre: "holding", adresse: motSiemens(+m[1]), type_donnee: "int16", bit: null };
  if ((m = a.match(/^%MD(\d+)$/))) return { type_registre: "holding", adresse: motSiemens(+m[1]), type_donnee: "float32", bit: null };
  if ((m = a.match(/^%M(\d+)\.([0-7])$/))) {
    const rel = +m[1] - base;
    if (rel < 0) throw new Error(`L'octet doit être ≥ ${base}`);
    // Siemens est "big-endian" : l'octet pair est l'octet de poids FORT du registre (bits 8 à 15)
    return { type_registre: "holding", adresse: Math.floor(rel / 2), type_donnee: "bool",
             bit: rel % 2 === 0 ? 8 + +m[2] : +m[2] };
  }
  if ((m = a.match(/^%Q(\d+)\.([0-7])$/))) return { type_registre: "coil", adresse: 8 * +m[1] + +m[2], type_donnee: "bool", bit: null };
  if ((m = a.match(/^%I(\d+)\.([0-7])$/))) return { type_registre: "discrete", adresse: 8 * +m[1] + +m[2], type_donnee: "bool", bit: null };
  if ((m = a.match(/^%IW(\d+)$/))) {
    if (+m[1] % 2 !== 0) throw new Error("%IW doit être pair");
    return { type_registre: "input", adresse: +m[1] / 2, type_donnee: "int16", bit: null };
  }
  throw new Error("Formats Siemens acceptés : %MW10, %MD20 (Real), %M10.3, %Q0.1, %I0.0, %IW64");
}