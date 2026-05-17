const { Op } = require('sequelize')
const { User } = require('../database')

/**
 * Назначает администратора по логину или email из переменной окружения.
 * Нужно для хостинга без Shell (например Render free tier).
 *
 * BOOTSTRAP_ADMIN_LOGIN=ваш_логин
 * или BOOTSTRAP_ADMIN_EMAIL=ваш@email.com
 */
async function bootstrapAdminFromEnv() {
  const login = process.env.BOOTSTRAP_ADMIN_LOGIN?.trim()
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim()

  if (!login && !email) {
    return
  }

  const where = login && email
    ? { [Op.or]: [{ login }, { email }] }
    : login
      ? { login }
      : { email }

  const user = await User.findOne({ where })

  if (!user) {
    const hint = login || email
    console.warn(
      `[bootstrap-admin] Пользователь «${hint}» не найден. Сначала зарегистрируйтесь на сайте, затем перезапустите сервер.`,
    )
    return
  }

  if (user.role === 'admin') {
    console.log(`[bootstrap-admin] ${user.login} уже администратор.`)
    return
  }

  user.role = 'admin'
  await user.save()
  console.log(`[bootstrap-admin] Готово: ${user.login} (${user.email}) назначен администратором.`)
}

module.exports = { bootstrapAdminFromEnv }
