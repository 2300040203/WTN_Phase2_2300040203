package com.huvvan.vehiclerental.user;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.huvvan.vehiclerental.user.dto.request.CreateUserProfileRequest;
import com.huvvan.vehiclerental.user.entity.ProfileStatus;
import com.huvvan.vehiclerental.user.exception.UserExceptions;
import com.huvvan.vehiclerental.user.repository.UserProfileRepository;
import com.huvvan.vehiclerental.user.service.UserProfileService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class UserServiceIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserProfileRepository repo;
    @Autowired UserProfileService service;
    private final SecretKey key=Keys.hmacShaKeyFor(Base64.getDecoder().decode("dGVzdC1zaWduaW5nLWtleS10aGF0LWlzLWxlZ2FzLWFuZC1zZWN1cmU="));
    @BeforeEach void clean(){repo.deleteAll();}
    private String token(UUID id,List<String> roles,String issuer,String userId){
        var b=Jwts.builder().subject("test").issuer(issuer).claim("roles",roles).issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+600000)).signWith(key);
        if(userId!=null)b.claim("userId",userId);
        return b.compact();
    }
    private String token(UUID id,List<String> roles){return token(id,roles,"vehicle-rental-auth",id.toString());}
    private String create(UUID id,String email) throws Exception{
        String body="{\"firstName\":\"Ada\",\"lastName\":\"Lovelace\",\"email\":\""+email+"\",\"phoneNumber\":\"123\",\"city\":\"London\"}";
        return mvc.perform(post("/api/users/profile").header("Authorization","Bearer "+token(id,List.of("CUSTOMER")))
            .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }
    @Test void jwtMissingMalformedIssuerSignatureAndExpiredRejected() throws Exception{
        UUID id=UUID.randomUUID();
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+token(id,List.of("CUSTOMER"),"vehicle-rental-auth",null))).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+token(id,List.of("CUSTOMER"),"vehicle-rental-auth","bad"))).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+token(id,List.of("CUSTOMER"),"wrong",id.toString()))).andExpect(status().isUnauthorized());
        SecretKey other=Keys.hmacShaKeyFor("different-signing-key-that-is-long-enough!".getBytes(StandardCharsets.UTF_8));
        String bad=Jwts.builder().subject("x").issuer("vehicle-rental-auth").claim("userId",id.toString()).claim("roles",List.of("CUSTOMER")).signWith(other).compact();
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+bad)).andExpect(status().isUnauthorized());
        String expired=Jwts.builder().subject("x").issuer("vehicle-rental-auth").claim("userId",id.toString()).claim("roles",List.of("CUSTOMER")).issuedAt(new Date(System.currentTimeMillis()-10000)).expiration(new Date(System.currentTimeMillis()-1000)).signWith(key).compact();
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+expired)).andExpect(status().isUnauthorized());
    }
    @Test void createOwnProfileAndCustomerCannotAccessAnotherProfile() throws Exception{
        UUID one=UUID.randomUUID(),two=UUID.randomUUID();
        String response=create(one,"one@example.com");
        UUID profileId=UUID.fromString(mapper.readTree(response).get("id").asText());
        mvc.perform(get("/api/users/me").header("Authorization","Bearer "+token(one,List.of("CUSTOMER")))).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("one@example.com"));
        mvc.perform(get("/api/users/"+profileId).header("Authorization","Bearer "+token(two,List.of("CUSTOMER")))).andExpect(status().isForbidden());
    }
    @Test void staffCannotAccessAdministrativeEndpoints() throws Exception{
        UUID id=UUID.randomUUID();
        mvc.perform(get("/api/users").header("Authorization","Bearer "+token(id,List.of("STAFF")))).andExpect(status().isForbidden());
        mvc.perform(get("/api/users/"+UUID.randomUUID()).header("Authorization","Bearer "+token(id,List.of("STAFF")))).andExpect(status().isForbidden());
    }
    @Test void restrictedAndUnknownJsonPropertiesRejected() throws Exception{
        UUID id=UUID.randomUUID();
        String auth="Bearer "+token(id,List.of("CUSTOMER"));
        mvc.perform(post("/api/users/profile").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"a@example.com\",\"authUserId\":\""+UUID.randomUUID()+"\"}")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(post("/api/users/profile").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"a@example.com\",\"password\":\"x\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/users/profile").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"a@example.com\",\"unknown\":\"x\"}")).andExpect(status().isBadRequest());
    }
    @Test void patchAbsentVersusNullAndPutReplacement() throws Exception{
        UUID id=UUID.randomUUID(); create(id,"put@example.com"); String auth="Bearer "+token(id,List.of("CUSTOMER"));
        mvc.perform(patch("/api/users/me").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"city\":\"London\",\"phoneNumber\":\"123\"}")).andExpect(status().isOk());
        mvc.perform(patch("/api/users/me").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"phoneNumber\":null}")).andExpect(status().isOk()).andExpect(jsonPath("$.phoneNumber").doesNotExist());
        mvc.perform(get("/api/users/me").header("Authorization",auth)).andExpect(jsonPath("$.city").value("London"));
        mvc.perform(put("/api/users/me").header("Authorization",auth).contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"Grace\",\"lastName\":\"Hopper\",\"email\":\"grace@example.com\",\"city\":\"New York\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.city").value("New York"));
        mvc.perform(get("/api/users/me").header("Authorization",auth)).andExpect(jsonPath("$.phoneNumber").doesNotExist()).andExpect(jsonPath("$.firstName").value("Grace"));
    }
    @Test void customerDeactivateAndAdminReactivate() throws Exception{
        UUID id=UUID.randomUUID(); create(id,"status@example.com"); String customer="Bearer "+token(id,List.of("CUSTOMER"));
        mvc.perform(delete("/api/users/me").header("Authorization",customer)).andExpect(status().isOk()).andExpect(jsonPath("$.profileStatus").value("INACTIVE"));
        String response=createAgain(id,"status@example.com");
        UUID profileId=UUID.fromString(mapper.readTree(response).get("id").asText());
        mvc.perform(patch("/api/users/"+profileId+"/status").header("Authorization","Bearer "+token(UUID.randomUUID(),List.of("ADMIN"))).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"ACTIVE\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.profileStatus").value("ACTIVE"));
    }
    private String createAgain(UUID id,String email) throws Exception{
        return mvc.perform(get("/api/users/me").header("Authorization","Bearer "+token(id,List.of("CUSTOMER")))).andReturn().getResponse().getContentAsString();
    }
    @Test void concurrentDuplicateCreationRejected() throws Exception{
        UUID id=UUID.randomUUID();
        ExecutorService pool=Executors.newFixedThreadPool(2);
        Callable<Boolean> call=()->{try{service.create(id,new CreateUserProfileRequest("A","B","a@example.com",null,null,null,null,null,null,null,null,null));return true;}catch(UserExceptions.DuplicateProfileException ex){return false;}};
        var f1=pool.submit(call);var f2=pool.submit(call);
        assertThat(List.of(f1.get(),f2.get())).containsExactlyInAnyOrder(true,false);
        pool.shutdown();
    }
    @Test void adminCanRetrieveSearchPaginateAndUpdateStatus() throws Exception{
        UUID customer=UUID.randomUUID(); create(customer,"admin@example.com");
        String response=createAgain(customer,"ignored@example.com");
        UUID profileId=UUID.fromString(mapper.readTree(response).get("id").asText());
        String admin="Bearer "+token(UUID.randomUUID(),List.of("ADMIN"));
        mvc.perform(get("/api/users/"+profileId).header("Authorization",admin)).andExpect(status().isOk());
        mvc.perform(get("/api/users").header("Authorization",admin).param("page","0").param("size","10").param("sort","createdAt,desc").param("search","ada").param("city","London")).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].email").value("admin@example.com"));
        mvc.perform(patch("/api/users/"+profileId+"/status").header("Authorization",admin).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INACTIVE\"}")).andExpect(status().isOk());
    }
    @Test void duplicateProfileRejected() throws Exception{
        UUID id=UUID.randomUUID(); create(id,"dup@example.com");
        mvc.perform(post("/api/users/profile").header("Authorization","Bearer "+token(id,List.of("CUSTOMER"))).contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"other@example.com\"}")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_PROFILE"));
    }
}
