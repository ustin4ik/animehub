const { User } = require('../database')

function getBootstrapCredentials() {
  const login = process.env.BOOTSTRAP_ADMIN_LOGIN?.trim() || ''
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim() || ''
  return { login, email }
}

function loginsMatch(storedLogin, bootstrapLogin) {
  if (!storedLogin || !bootstrapLogin) {
    return false
  }
  return storedLogin.trim().toLowerCase() === bootstrapLogin.trim().toLowerCase()
}

function emailsMatch(storedEmail, bootstrapEmail) {
  if (!storedEmail || !bootstrapEmail) {
    return false
  }
  return storedEmail.trim().toLowerCase() === bootstrapEmail.trim().toLowerCase()
}

function userMatchesBootstrap(user) {
  const { login, email } = getBootstrapCredentials()
  if (!login && !email) {
    return false
  }
  if (login && loginsMatch(user.login, login)) {
    return true
  }
  if (email && emailsMatch(user.email, email)) {
    return true
  }
  return false
}

async function findUserForBootstrap() {
  const { login, email } = getBootstrapCredentials()
  if (!login && !email) {
    return null
  }

  const users = await User.findAll({
    attributes: ['id', 'login', 'email', 'role'],
    limit: 50,
  })

  return (
    users.find(
      (item) =>
        (login && loginsMatch(item.login, login)) || (email && emailsMatch(item.email, email)),
    ) || null
  )
}

async function promoteUserToAdminIfBootstrapMatch(user) {
  if (!user || user.role === 'admin') {
    return user
  }
  if (!userMatchesBootstrap(user)) {
    return user
  }

  user.role = 'admin'
  await user.save()
  console.log(`[bootstrap-admin] Готово: ${user.login} (${user.email}) назначен администратором.`)
  return user
}

/**
 * При старте сервера. После перезапуска база на Render free может быть пустой —
 * тогда админ назначается при регистрации, входе или запросе /users/me.
 */
async function bootstrapAdminFromEnv() {
  const { login, email } = getBootstrapCredentials()

  if (!login && !email) {
    return
  }

  const user = await findUserForBootstrap()

  if (!user) {
    const hint = login || email
    const totalUsers = await User.count()
    console.warn(
      `[bootstrap-admin] Пользователь «${hint}» не найден. В базе ${totalUsers} пользователь(ей).`,
    )
    if (totalUsers > 0) {
      const all = await User.findAll({ attributes: ['login'], limit: 20 })
      const logins = all.map((item) => item.login).join(', ')
      console.warn(`[bootstrap-admin] Логины в базе: ${logins}`)
    } else {
      console.warn(
        '[bootstrap-admin] База пуста — зарегистрируйтесь на сайте (Netlify), затем войдите. Не перезапускайте Render.',
      )
    }
    return
  }

  const fullUser = await User.findByPk(user.id)
  if (fullUser?.role === 'admin') {
    console.log(`[bootstrap-admin] ${fullUser.login} уже администратор.`)
    return
  }

  await promoteUserToAdminIfBootstrapMatch(fullUser)
}

module.exports = {
  bootstrapAdminFromEnv,
  promoteUserToAdminIfBootstrapMatch,
  userMatchesBootstrap,
}
