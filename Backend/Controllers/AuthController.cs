using Microsoft.AspNetCore.Mvc;
using DocVersionControl.DTOs;
using DocVersionControl.Services;

namespace DocVersionControl.Controllers;

[ApiController, Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    public AuthController(IAuthService auth) => _auth = auth;

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var res = await _auth.LoginAsync(dto);
        return res == null ? Unauthorized(new { message = "Credenciales incorrectas" }) : Ok(res);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var res = await _auth.RegisterAsync(dto);
        return res == null ? BadRequest(new { message = "El correo ya está registrado" }) : Ok(res);
    }
}
