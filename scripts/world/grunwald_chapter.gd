extends RefCounted

enum Stage { HELP_VILLAGE, REPORTS, CRYPT, GUILD, INVITATION, COMPLETE }

const FAVOR_GOAL: int = 3
const FAVOR_FLAGS: Array[String] = ["leaves_quest_complete", "ferro_quest_complete", "harvest_done", "landing_done"]
const TITLE: String = "Capítulo 1 · Um nome em Grünwald"
const LETTER: String = "À pessoa que ajudou Grünwald,\n\nNicasia leu os relatos que a Guilda enviou sobre a vila e o Marco Partido. Ela quer ouvir de você o que aconteceu na ruína e do que os moradores precisam.\n\nConvido você para uma reunião com minha família no Castelo Morigan. Siga pela Estrada Real até Vadronia e apresente esta carta à guarda.\n\nBeatrice Morigan, regente de Vadronia"


static func favors(flags: Dictionary) -> int:
	var count: int = 0
	for flag: String in FAVOR_FLAGS:
		if flags.get(flag, false) == true:
			count += 1
	return count


static func stage(flags: Dictionary) -> Stage:
	if flags.get("morigan_invitation_received", false) == true:
		return Stage.COMPLETE
	if flags.get("grunwald_report_endorsed", false) == true:
		return Stage.INVITATION
	if favors(flags) < FAVOR_GOAL:
		return Stage.HELP_VILLAGE
	if flags.get("crypt_cleared", false) == true:
		return Stage.GUILD
	if flags.get("road_quest_complete", false) != true:
		return Stage.REPORTS
	return Stage.CRYPT


static func objective(flags: Dictionary, in_crypt: bool) -> String:
	if in_crypt:
		return "Volte a Grünwald pelo selo azul." if flags.get("crypt_cleared", false) == true else "Derrote o Guardião Sem Nome e volte a Grünwald pelo selo azul."
	match stage(flags):
		Stage.HELP_VILLAGE:
			return "Conclua três pedidos dos moradores (%d/%d). Você pode ajudar Gerda, Elsbeth, Henning ou Eliza." % [favors(flags), FAVOR_GOAL]
		Stage.REPORTS:
			return "Confira os três relatos sobre o Marco Partido na praça de Grünwald."
		Stage.CRYPT:
			return "Siga a trilha ao nordeste e investigue a Cripta do Marco Partido."
		Stage.GUILD:
			return "Conte a Brunna, da Guilda, sobre a cripta. Procure-a na sede pela manhã ou na praça à tarde."
		Stage.INVITATION:
			return "Vá ao posto da Estrada Real, na saída leste da praça, e retire a carta selada."
		Stage.COMPLETE:
			return "Capítulo concluído · Convite dos Morigan recebido."
	return ""
